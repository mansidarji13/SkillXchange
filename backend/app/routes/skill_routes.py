
from flask import Blueprint
from flask_jwt_extended import jwt_required, get_jwt_identity

from .. import db
from ..models import User, Profile, Skill, UserSkill


skill_bp = Blueprint("skills", __name__)



# GET ALL TEACHERS WITH THEIR TEACHING SKILLS
@skill_bp.route("/", methods=["GET"])
@jwt_required()
def browse_skills():

    current_user_id = int(get_jwt_identity())

    results = (
        db.session.query(UserSkill, Skill, User, Profile)
        .join(Skill, UserSkill.skill_id == Skill.id)
        .join(User, UserSkill.user_id == User.id)
        .join(Profile, Profile.user_id == User.id)
        .filter(
            UserSkill.skill_type == "teach",
            UserSkill.user_id != current_user_id
        )
        .order_by(User.id, Skill.name)
        .all()
    )

    teachers = {}

    for user_skill, skill, user, profile in results:

        # Create one teacher entry per user
        if user.id not in teachers:

            teachers[user.id] = {
                "user_id": user.id,
                "profile_id": profile.id,
                "teacher": profile.full_name,
                "bio": profile.bio,
                "location": profile.location,
                "availability": profile.availability,
                "learning_mode": profile.learning_mode,
                "profile_image": profile.profile_image,
                "skills": []
            }

        # Add each teaching skill to that teacher
        teachers[user.id]["skills"].append({
            "id": user_skill.id,
            "skill_id": skill.id,
            "title": skill.name,
            "category": skill.category,
            "description": skill.description,
            "level": user_skill.proficiency_level
        })

    teacher_list = list(teachers.values())

    total_listings = sum(
        len(teacher["skills"]) for teacher in teacher_list
    )

    return {
        "status": "success",
        "count": len(teacher_list),
        "total_listings": total_listings,
        "skills": teacher_list
    }, 200



# GET MATCHED STUDENTS FOR THE LOGGED-IN USER
@skill_bp.route("/matches", methods=["GET"])
@jwt_required()
def get_matches():

    current_user_id = int(get_jwt_identity())

    # Get logged-in user's skills
    my_skills = (
        db.session.query(UserSkill, Skill)
        .join(Skill, UserSkill.skill_id == Skill.id)
        .filter(UserSkill.user_id == current_user_id)
        .all()
    )

    my_teach = {
        skill.name.lower(): skill
        for user_skill, skill in my_skills
        if user_skill.skill_type == "teach"
    }

    my_learn = {
        skill.name.lower(): skill
        for user_skill, skill in my_skills
        if user_skill.skill_type == "learn"
    }

    total_interests = len(my_teach) + len(my_learn)

    if total_interests == 0:
        return {
            "status": "success",
            "count": 0,
            "matches": [],
            "message": "Please add skills to your profile first."
        }, 200

    # Get other students
    profiles = Profile.query.filter(
        Profile.user_id != current_user_id
    ).all()

    matches = []

    for profile in profiles:

        user_id = profile.user_id

        student_skills = (
            db.session.query(UserSkill, Skill)
            .join(Skill, UserSkill.skill_id == Skill.id)
            .filter(UserSkill.user_id == user_id)
            .all()
        )

        teach_skills = [
            {
                "id": user_skill.id,
                "skill_id": skill.id,
                "title": skill.name,
                "category": skill.category
            }
            for user_skill, skill in student_skills
            if user_skill.skill_type == "teach"
        ]

        learn_skills = [
            {
                "id": skill.id,
                "title": skill.name
            }
            for user_skill, skill in student_skills
            if user_skill.skill_type == "learn"
        ]

        # Match their teaching skills with my learning skills
        teaching_matches = [
            item for item in teach_skills
            if item["title"].lower() in my_learn
        ]

        # Match their learning skills with my teaching skills
        learning_matches = [
            item for item in learn_skills
            if item["title"].lower() in my_teach
        ]

        teach_count = len(teaching_matches)
        learn_count = len(learning_matches)

        # Ignore students with no matching interests
        if teach_count == 0 and learn_count == 0:
            continue

        # Calculate match percentage
        match_percentage = round(
            ((teach_count + learn_count) / total_interests) * 100
        )

        # Use a real teaching listing ID for skill details
        selected_skill = (
            teaching_matches[0]
            if teaching_matches
            else teach_skills[0]
        )

        matches.append({
            "id": selected_skill["id"],
            "user_id": user_id,
            "profile_id": profile.id,
            "name": profile.full_name,
            "role": profile.role or "Student",
            "bio": profile.bio or "",
            "location": profile.location or "",
            "availability": profile.availability or "Not specified",
            "learning_mode": profile.learning_mode or "Online",
            "profile_image": profile.profile_image,

            "skill": selected_skill["title"],
            "category": selected_skill["category"] or "Other",

            "wants_to_learn": (
                learning_matches[0]["title"]
                if learning_matches else "Not specified"
            ),

            "teaching_matches": teaching_matches,
            "learning_matches": learning_matches,

            "tags": [item["title"] for item in teach_skills],
            "match": min(match_percentage, 100)
        })

    # Highest matching students first
    matches.sort(
        key=lambda item: item["match"],
        reverse=True
    )

    return {
        "status": "success",
        "count": len(matches),
        "matches": matches
    }, 200


# GET DETAILS OF ONE SKILL LISTING
@skill_bp.route("/<int:user_skill_id>", methods=["GET"])
@jwt_required()
def get_skill_details(user_skill_id):

    current_user_id = int(get_jwt_identity())

    result = (
        db.session.query(UserSkill, Skill, User, Profile)
        .join(Skill, UserSkill.skill_id == Skill.id)
        .join(User, UserSkill.user_id == User.id)
        .join(Profile, Profile.user_id == User.id)
        .filter(
            UserSkill.id == user_skill_id,
            UserSkill.skill_type == "teach",
            UserSkill.user_id != current_user_id
        )
        .first()
    )

    if not result:
        return {
            "status": "error",
            "message": "Skill listing not found"
        }, 404

    user_skill, skill, user, profile = result

    # All skills this teacher can teach
    teaching_rows = (
        db.session.query(UserSkill, Skill)
        .join(Skill, UserSkill.skill_id == Skill.id)
        .filter(
            UserSkill.user_id == user.id,
            UserSkill.skill_type == "teach"
        )
        .all()
    )

    teaches = [
        {
            "id": teaching_skill.id,
            "title": teaching_skill.name,
            "category": teaching_skill.category,
            "description": teaching_skill.description,
            "level": teaching_user_skill.proficiency_level
        }
        for teaching_user_skill, teaching_skill in teaching_rows
    ]

    # Skills this teacher wants to learn
    learning_rows = (
        db.session.query(Skill)
        .join(UserSkill, UserSkill.skill_id == Skill.id)
        .filter(
            UserSkill.user_id == user.id,
            UserSkill.skill_type == "learn"
        )
        .all()
    )

    wants_to_learn = [
        {
            "id": learning_skill.id,
            "title": learning_skill.name
        }
        for learning_skill in learning_rows
    ]

    return {
        "status": "success",
        "skill": {
            "id": user_skill.id,
            "skill_id": skill.id,
            "title": skill.name,
            "category": skill.category,
            "description": skill.description,
            "level": user_skill.proficiency_level,

            "teacher": profile.full_name,
            "user_id": user.id,
            "profile_id": profile.id,

            "bio": profile.bio,
            "location": profile.location,
            "availability": profile.availability,
            "learning_mode": profile.learning_mode,
            "profile_image": profile.profile_image,

            "teaches": teaches,
            "wants_to_learn": wants_to_learn
        }
    }, 200

# GET LOGGED-IN USER'S TEACHING SKILLS
@skill_bp.route("/my-teaching-skills", methods=["GET"])
@jwt_required()
def get_my_teaching_skills():

    current_user_id = int(get_jwt_identity())

    results = (
        db.session.query(UserSkill, Skill)
        .join(Skill, UserSkill.skill_id == Skill.id)
        .filter(
            UserSkill.user_id == current_user_id,
            UserSkill.skill_type == "teach"
        )
        .order_by(Skill.name)
        .all()
    )

    skills = [
        {
            "id": user_skill.id,
            "skill_id": skill.id,
            "name": skill.name,
            "level": user_skill.proficiency_level
        }
        for user_skill, skill in results
    ]

    return {
        "status": "success",
        "skills": skills
    }, 200
