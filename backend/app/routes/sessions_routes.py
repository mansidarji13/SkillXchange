
from datetime import datetime, timezone

from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity

from .. import db
from ..models import Session, Exchange
from sqlalchemy import or_


sessions_bp = Blueprint("sessions", __name__)


def session_to_dict(session):
    exchange = session.exchange

    # Identify which skill is being taught in this session.
    if session.teacher_id == exchange.requester_id:
        skill = exchange.skill_offered
    else:
        skill = exchange.skill_requested

    return {
        "id": session.id,
        "exchange_id": session.exchange_id,

        "teacher_id": session.teacher_id,
        "teacher_name": session.teacher.full_name,

        "learner_id": session.learner_id,
        "learner_name": session.learner.full_name,

        "skill_id": skill.id,
        "skill_name": skill.name,

        "scheduled_at": (
            session.scheduled_at.replace(
                tzinfo=timezone.utc
            ).isoformat()
            if session.scheduled_at else None
        ),

        "duration_minutes": session.duration_minutes,
        "learning_mode": session.learning_mode,
        "meeting_link": session.meeting_link,
        "status": session.status,

        "created_at": (
            session.created_at.isoformat()
            if session.created_at else None
        )
    }


def get_user_session(session_id, user_id):
    session = db.session.get(Session, session_id)

    if not session:
        return None, ({
            "status": "error",
            "message": "Session not found."
        }, 404)

    if user_id not in [session.teacher_id, session.learner_id]:
        return None, ({
            "status": "error",
            "message": "You are not allowed to access this session."
        }, 403)

    return session, None


# CREATE A SESSION FOR AN ACCEPTED EXCHANGE
@sessions_bp.route("/", methods=["POST"])
@jwt_required()
def create_session():

    current_user_id = int(get_jwt_identity())
    data = request.get_json() or {}

    exchange_id = data.get("exchange_id")
    skill_id = data.get("skill_id")
    scheduled_at = data.get("scheduled_at")
    duration_minutes = data.get("duration_minutes", 60)
    learning_mode = data.get("learning_mode", "Online")
    meeting_link = data.get("meeting_link")

    if not all([exchange_id, skill_id, scheduled_at]):
        return {
            "status": "error",
            "message": "Exchange, skill and scheduled date/time are required."
        }, 400

    try:
        exchange_id = int(exchange_id)
        skill_id = int(skill_id)
        duration_minutes = int(duration_minutes)
    except (ValueError, TypeError):
        return {
            "status": "error",
            "message": "Invalid exchange, skill or duration value."
        }, 400

    if duration_minutes < 15 or duration_minutes > 240:
        return {
            "status": "error",
            "message": "Session duration must be between 15 and 240 minutes."
        }, 400

    learning_mode = str(learning_mode).strip().capitalize()

    if learning_mode not in ["Online", "In-person"]:
        return {
            "status": "error",
            "message": "Learning mode must be Online or In-person."
        }, 400

    # Check the date and time.
    try:
        scheduled_datetime = datetime.fromisoformat(
            str(scheduled_at).replace("Z", "+00:00")
        )

        if scheduled_datetime.tzinfo is not None:
            scheduled_datetime = scheduled_datetime.astimezone(
                timezone.utc
            ).replace(tzinfo=None)

    except (ValueError, TypeError):
        return {
            "status": "error",
            "message": "Invalid scheduled date/time format."
        }, 400

    current_datetime = datetime.now(timezone.utc).replace(
        tzinfo=None
    )

    if scheduled_datetime <= current_datetime:
        return {
            "status": "error",
            "message": "Please select a future date and time."
        }, 400

    exchange = db.session.get(Exchange, exchange_id)

    if not exchange:
        return {
            "status": "error",
            "message": "Exchange request not found."
        }, 404

    if current_user_id not in [
        exchange.requester_id,
        exchange.receiver_id
    ]:
        return {
            "status": "error",
            "message": "You are not part of this exchange."
        }, 403

    if exchange.status != "Accepted":
        return {
            "status": "error",
            "message": "Sessions can only be scheduled for accepted exchanges."
        }, 400

    # Assign teacher and learner according to the selected skill.
    if skill_id == exchange.skill_offered_id:
        teacher_id = exchange.requester_id
        learner_id = exchange.receiver_id

    elif skill_id == exchange.skill_requested_id:
        teacher_id = exchange.receiver_id
        learner_id = exchange.requester_id

    else:
        return {
            "status": "error",
            "message": "The selected skill does not belong to this exchange."
        }, 400

    session = Session(
        exchange_id=exchange.id,
        teacher_id=teacher_id,
        learner_id=learner_id,
        scheduled_at=scheduled_datetime,
        duration_minutes=duration_minutes,
        learning_mode=learning_mode,
        meeting_link=meeting_link,
        status="Scheduled"
    )

    try:
        db.session.add(session)
        db.session.commit()

        return {
            "status": "success",
            "message": "Learning session scheduled successfully.",
            "session": session_to_dict(session)
        }, 201

    except Exception:
        db.session.rollback()
        return {
            "status": "error",
            "message": "Unable to schedule the session."
        }, 500


# GET ALL SESSIONS FOR THE LOGGED-IN USER
@sessions_bp.route("/", methods=["GET"])
@jwt_required()
def get_sessions():

    current_user_id = int(get_jwt_identity())

    sessions = (
        Session.query
        .filter(
        or_(
            Session.teacher_id == current_user_id,
            Session.learner_id == current_user_id
        )
        
        )
        .order_by(Session.scheduled_at.asc())
        .all()
    )

    return {
        "status": "success",
        "count": len(sessions),
        "sessions": [
            session_to_dict(session)
            for session in sessions
        ]
    }, 200


# GET ONE SESSION
@sessions_bp.route("/<int:session_id>", methods=["GET"])
@jwt_required()
def get_session_details(session_id):

    current_user_id = int(get_jwt_identity())

    session, error = get_user_session(
        session_id,
        current_user_id
    )

    if error:
        return error

    return {
        "status": "success",
        "session": session_to_dict(session)
    }, 200


# COMPLETE OR CANCEL A SESSION
@sessions_bp.route("/<int:session_id>/status", methods=["PATCH"])
@jwt_required()
def update_session_status(session_id):

    current_user_id = int(get_jwt_identity())
    data = request.get_json() or {}

    new_status = str(data.get("status", "")).strip().capitalize()

    if new_status not in ["Completed", "Cancelled"]:
        return {
            "status": "error",
            "message": "Status must be Completed or Cancelled."
        }, 400

    session, error = get_user_session(
        session_id,
        current_user_id
    )

    if error:
        return error

    if session.status != "Scheduled":
        return {
            "status": "error",
            "message": "Only scheduled sessions can be updated."
        }, 400

    session.status = new_status

    try:
        db.session.commit()

        return {
            "status": "success",
            "message": f"Session {new_status.lower()} successfully.",
            "session": session_to_dict(session)
        }, 200

    except Exception:
        db.session.rollback()

        return {
            "status": "error",
            "message": "Unable to update session status."
        }, 500
