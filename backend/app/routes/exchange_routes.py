
from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity

from .. import db
from ..models import Exchange, User, Skill, UserSkill, Profile


exchange_bp = Blueprint("exchanges", __name__)


def exchange_to_dict(exchange):
    requester_profile = Profile.query.filter_by(
        user_id=exchange.requester_id
    ).first()

    receiver_profile = Profile.query.filter_by(
        user_id=exchange.receiver_id
    ).first()

    return {
        "id": exchange.id,
        "requester_id": exchange.requester_id,
        "receiver_id": exchange.receiver_id,

        "requester_name": (
            requester_profile.full_name
            if requester_profile else exchange.requester.full_name
        ),

        "receiver_name": (
            receiver_profile.full_name
            if receiver_profile else exchange.receiver.full_name
        ),

        "skill_offered_id": exchange.skill_offered_id,
        "skill_offered": exchange.skill_offered.name,

        "skill_requested_id": exchange.skill_requested_id,
        "skill_requested": exchange.skill_requested.name,

        "message": exchange.message,
        "status": exchange.status,

        "created_at": (
            exchange.created_at.isoformat()
            if exchange.created_at else None
        ),

        "updated_at": (
            exchange.updated_at.isoformat()
            if exchange.updated_at else None
        )
    }


# CREATE A SKILL EXCHANGE REQUEST
@exchange_bp.route("/", methods=["POST"])
@jwt_required()
def create_exchange():

    current_user_id = int(get_jwt_identity())
    data = request.get_json() or {}

    receiver_id = data.get("receiver_id")
    skill_offered_id = data.get("skill_offered_id")
    skill_requested_id = data.get("skill_requested_id")
    message = data.get("message", "").strip()

    if not all([receiver_id, skill_offered_id, skill_requested_id]):
        return {
            "status": "error",
            "message": "Receiver, offered skill and requested skill are required."
        }, 400

    try:
        receiver_id = int(receiver_id)
        skill_offered_id = int(skill_offered_id)
        skill_requested_id = int(skill_requested_id)
    except (ValueError, TypeError):
        return {
            "status": "error",
            "message": "Invalid user or skill ID."
        }, 400

    if receiver_id == current_user_id:
        return {
            "status": "error",
            "message": "You cannot send an exchange request to yourself."
        }, 400

    receiver = db.session.get(User, receiver_id)
    offered_skill = db.session.get(Skill, skill_offered_id)
    requested_skill = db.session.get(Skill, skill_requested_id)

    if not receiver or not offered_skill or not requested_skill:
        return {
            "status": "error",
            "message": "User or skill not found."
        }, 404

    # The requester must actually teach the offered skill.
    offered_listing = UserSkill.query.filter_by(
        user_id=current_user_id,
        skill_id=skill_offered_id,
        skill_type="teach"
    ).first()

    # The receiver must actually teach the requested skill.
    requested_listing = UserSkill.query.filter_by(
        user_id=receiver_id,
        skill_id=skill_requested_id,
        skill_type="teach"
    ).first()

    if not offered_listing:
        return {
            "status": "error",
            "message": "You can only offer a skill listed in your teaching skills."
        }, 400

    if not requested_listing:
        return {
            "status": "error",
            "message": "The selected user is not teaching this skill."
        }, 400

     # Check the most recent request for this exact exchange
    existing = Exchange.query.filter_by(
        requester_id=current_user_id,
        receiver_id=receiver_id,
        skill_offered_id=skill_offered_id,
        skill_requested_id=skill_requested_id
    ).order_by(
        Exchange.created_at.desc(),
        Exchange.id.desc()
    ).first()

    # Block if the latest request is Pending or Accepted
    if existing and existing.status in ["Pending", "Accepted"]:
        return {
            "status": "error",
            "message": (
                "You already have a pending or accepted "
                "request for this skill exchange."
            )
        }, 409

# If the latest request was Rejected, allow a new request
    
    exchange = Exchange(
        requester_id=current_user_id,
        receiver_id=receiver_id,
        skill_offered_id=skill_offered_id,
        skill_requested_id=skill_requested_id,
        message=message,
        status="Pending"
    )

    db.session.add(exchange)
    db.session.commit()

    return {
        "status": "success",
        "message": "Skill exchange request sent successfully.",
        "exchange": exchange_to_dict(exchange)
    }, 201


# GET REQUESTS RECEIVED BY THE LOGGED-IN USER
@exchange_bp.route("/incoming", methods=["GET"])
@jwt_required()
def get_incoming_requests():

    current_user_id = int(get_jwt_identity())

    exchanges = (
        Exchange.query
        .filter_by(receiver_id=current_user_id)
        .order_by(Exchange.created_at.desc())
        .all()
    )

    return {
        "status": "success",
        "count": len(exchanges),
        "requests": [
            exchange_to_dict(exchange)
            for exchange in exchanges
        ]
    }, 200


# GET REQUESTS SENT BY THE LOGGED-IN USER
@exchange_bp.route("/sent", methods=["GET"])
@jwt_required()
def get_sent_requests():

    current_user_id = int(get_jwt_identity())

    exchanges = (
        Exchange.query
        .filter_by(requester_id=current_user_id)
        .order_by(Exchange.created_at.desc())
        .all()
    )

    return {
        "status": "success",
        "count": len(exchanges),
        "requests": [
            exchange_to_dict(exchange)
            for exchange in exchanges
        ]
    }, 200


# ACCEPT OR REJECT AN INCOMING REQUEST
@exchange_bp.route("/<int:exchange_id>/status", methods=["PATCH"])
@jwt_required()
def update_exchange_status(exchange_id):

    current_user_id = int(get_jwt_identity())
    data = request.get_json() or {}

    new_status = data.get("status", "").strip().capitalize()

    if new_status not in ["Accepted", "Rejected"]:
        return {
            "status": "error",
            "message": "Status must be Accepted or Rejected."
        }, 400

    exchange = db.session.get(Exchange, exchange_id)

    if not exchange:
        return {
            "status": "error",
            "message": "Exchange request not found."
        }, 404

    if exchange.receiver_id != current_user_id:
        return {
            "status": "error",
            "message": "You are not allowed to update this request."
        }, 403

    if exchange.status != "Pending":
        return {
            "status": "error",
            "message": "Only pending requests can be updated."
        }, 400

    exchange.status = new_status
    db.session.commit()

    return {
        "status": "success",
        "message": f"Request {new_status.lower()} successfully.",
        "exchange": exchange_to_dict(exchange)
    }, 200
