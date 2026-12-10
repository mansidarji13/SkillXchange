
from flask import Blueprint
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy import or_

from .. import db
from ..models import User, Profile, Skill, UserSkill, Exchange


dashboard_bp = Blueprint("dashboard", __name__)


@dashboard_bp.route("/", methods=["GET"])
@jwt_required()
def get_dashboard():

    current_user_id = int(get_jwt_identity())

    user = db.session.get(User, current_user_id)

    if not user:
        return {
            "status": "error",
            "message": "User not found"
        }, 404

    profile = Profile.query.filter_by(
        user_id=current_user_id
    ).first()

    # 1. Learning skills
    learning_rows = (
        db.session.query(UserSkill, Skill)
        .join(Skill, UserSkill.skill_id == Skill.id)
        .filter(
            UserSkill.user_id == current_user_id,
            UserSkill.skill_type == "learn"
        )
        .all()
    )

    learning_skills = [
        {
            "id": user_skill.id,
            "skill_id": skill.id,
            "title": skill.name,
            "category": skill.category,
            "proficiency_level": user_skill.proficiency_level
        }
        for user_skill, skill in learning_rows
    ]

    # 2. Teaching skills
    teaching_rows = (
        db.session.query(UserSkill, Skill)
        .join(Skill, UserSkill.skill_id == Skill.id)
        .filter(
            UserSkill.user_id == current_user_id,
            UserSkill.skill_type == "teach"
        )
        .all()
    )

    teaching_skills = [
        {
            "id": user_skill.id,
            "skill_id": skill.id,
            "title": skill.name,
            "category": skill.category
        }
        for user_skill, skill in teaching_rows
    ]

    # 3. Exchange request statistics
    incoming_pending = Exchange.query.filter_by(
        receiver_id=current_user_id,
        status="Pending"
    ).count()

    sent_pending = Exchange.query.filter_by(
        requester_id=current_user_id,
        status="Pending"
    ).count()

    active_requests = incoming_pending + sent_pending

    # 4. Recent exchange activity
    recent_exchanges = (
        Exchange.query
        .filter(
            or_(
                Exchange.requester_id == current_user_id,
                Exchange.receiver_id == current_user_id
            )
        )
        .order_by(Exchange.created_at.desc())
        .limit(5)
        .all()
    )

    recent_activity = []

    for exchange in recent_exchanges:

        is_sender = exchange.requester_id == current_user_id

        other_user = (
            exchange.receiver if is_sender
            else exchange.requester
        )

        other_profile = Profile.query.filter_by(
            user_id=other_user.id
        ).first()

        recent_activity.append({
            "id": exchange.id,
            "person": (
                other_profile.full_name
                if other_profile
                else other_user.full_name
            ),
            "direction": "sent" if is_sender else "received",
            "skill_offered": exchange.skill_offered.name,
            "skill_requested": exchange.skill_requested.name,
            "status": exchange.status,
            "created_at": (
                exchange.created_at.isoformat()
                if exchange.created_at else None
            )
        })

    # 5. Recommendations based on learning interests
    learning_skill_ids = [
        item["skill_id"] for item in learning_skills
    ]

    recommendations = []

    if learning_skill_ids:

        recommendation_rows = (
            db.session.query(UserSkill, Skill, User, Profile)
            .join(Skill, UserSkill.skill_id == Skill.id)
            .join(User, UserSkill.user_id == User.id)
            .join(Profile, Profile.user_id == User.id)
            .filter(
                UserSkill.skill_type == "teach",
                UserSkill.skill_id.in_(learning_skill_ids),
                UserSkill.user_id != current_user_id
            )
            .order_by(User.id, Skill.name)
            .limit(6)
            .all()
        )

        for user_skill, skill, teacher, teacher_profile in recommendation_rows:

            recommendations.append({
                "id": user_skill.id,
                "skill_id": skill.id,
                "title": skill.name,
                "category": skill.category,
                "user_id": teacher.id,
                "profile_id": teacher_profile.id,
                "teacher": teacher_profile.full_name,
                "bio": teacher_profile.bio,
                "location": teacher_profile.location,
                "profile_image": teacher_profile.profile_image
            })

    return {
        "status": "success",

        "user": {
            "id": user.id,
            "full_name": (
                profile.full_name if profile
                else user.full_name
            )
        },

        "stats": {
            "skills_learning": len(learning_skills),
            "incoming_requests": incoming_pending,
            "sent_requests": sent_pending,
            "active_requests": active_requests,

            # These require the documented session
            # and rating tables.
            "sessions_completed": None,
            "rating": None
        },

        "learning_skills": learning_skills,
        "teaching_skills": teaching_skills,

        "recent_activity": recent_activity,
        "recommendations": recommendations

    }, 200
