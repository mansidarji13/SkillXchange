
from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity

from .. import db
from ..models import Message, Exchange, User, Profile, Notification


message_bp = Blueprint("messages", __name__)


# Check whether the logged-in user belongs to an accepted exchange
def get_accepted_exchange(exchange_id, user_id):

    exchange = db.session.get(Exchange, exchange_id)

    if not exchange:
        return None, "Exchange not found."

    if user_id not in [
        exchange.requester_id,
        exchange.receiver_id
    ]:
        return None, "You are not a participant in this exchange."

    if exchange.status != "Accepted":
        return None, "Messaging is available only for accepted exchanges."

    return exchange, None


# Convert message into JSON
def message_to_dict(message):

    return {
        "id": message.id,
        "sender_id": message.sender_id,
        "receiver_id": message.receiver_id,
        "exchange_id": message.exchange_id,
        "message": message.message,
        "is_read": message.is_read,
        "created_at": (
            message.created_at.isoformat()
            if message.created_at else None
        )
    }


# GET ALL CONVERSATIONS FOR LOGGED-IN USER
@message_bp.route("/inbox", methods=["GET"])
@jwt_required()
def get_inbox():

    current_user_id = int(get_jwt_identity())

    exchanges = (
        Exchange.query
        .filter(
            Exchange.status == "Accepted",
            db.or_(
                Exchange.requester_id == current_user_id,
                Exchange.receiver_id == current_user_id
            )
        )
        .order_by(Exchange.updated_at.desc(), Exchange.id.desc())
        .all()
    )

    conversations = []

    for exchange in exchanges:

        other_user_id = (
            exchange.receiver_id
            if exchange.requester_id == current_user_id
            else exchange.requester_id
        )

        other_user = db.session.get(User, other_user_id)

        profile = Profile.query.filter_by(
            user_id=other_user_id
        ).first()

        last_message = (
            Message.query
            .filter_by(exchange_id=exchange.id)
            .order_by(
                Message.created_at.desc(),
                Message.id.desc()
            )
            .first()
        )

        unread_count = Message.query.filter_by(
            exchange_id=exchange.id,
            receiver_id=current_user_id,
            is_read=False
        ).count()

        conversations.append({
            "exchange_id": exchange.id,
            "other_user": {
                "id": other_user.id,
                "full_name": (
                    profile.full_name
                    if profile else other_user.full_name
                ),
                "profile_image": (
                    profile.profile_image
                    if profile else None
                )
            },
            "skill_offered": exchange.skill_offered.name,
            "skill_requested": exchange.skill_requested.name,
            "last_message": (
                message_to_dict(last_message)
                if last_message else None
            ),
            "unread_count": unread_count
        })

    # Sort conversations by latest message
    conversations.sort(
        key=lambda item: (
            item["last_message"]["created_at"]
            if item["last_message"]
            else ""
        ),
        reverse=True
    )

    return {
        "status": "success",
        "count": len(conversations),
        "conversations": conversations
    }, 200


# GET CHAT HISTORY FOR AN EXCHANGE
@message_bp.route("/<int:exchange_id>", methods=["GET"])
@jwt_required()
def get_chat_history(exchange_id):

    current_user_id = int(get_jwt_identity())

    exchange, error = get_accepted_exchange(
        exchange_id,
        current_user_id
    )

    if error:
        status_code = 404 if error == "Exchange not found." else 403

        return {
            "status": "error",
            "message": error
        }, status_code

    limit = request.args.get("limit", 50, type=int)
    before_id = request.args.get("before_id", type=int)

    limit = max(1, min(limit, 100))

    query = Message.query.filter_by(
        exchange_id=exchange_id
    )

    # Load older messages when pagination is requested
    if before_id:
        query = query.filter(
            Message.id < before_id
        )

    messages = (
        query
        .order_by(
            Message.created_at.desc(),
            Message.id.desc()
        )
        .limit(limit)
        .all()
    )

    # Mark received messages as read
    unread_messages = Message.query.filter_by(
        exchange_id=exchange_id,
        receiver_id=current_user_id,
        is_read=False
    ).all()

    for message in unread_messages:
        message.is_read = True

    db.session.commit()

    # Display messages in chronological order
    messages.reverse()

    return {
        "status": "success",
        "exchange_id": exchange_id,
        "count": len(messages),
        "messages": [
            message_to_dict(message)
            for message in messages
        ],
        "has_more": len(messages) == limit
    }, 200


# SEND A MESSAGE AND CREATE A NOTIFICATION
@message_bp.route("/send", methods=["POST"])
@jwt_required()
def send_message():

    current_user_id = int(get_jwt_identity())

    data = request.get_json() or {}

    exchange_id = data.get("exchange_id")
    message_text = data.get("message", "")

    if not exchange_id or not isinstance(message_text, str):
        return {
            "status": "error",
            "message": "Exchange ID and message are required."
        }, 400

    message_text = message_text.strip()

    if not message_text:
        return {
            "status": "error",
            "message": "Message cannot be empty."
        }, 400

    if len(message_text) > 60000:
        return {
            "status": "error",
            "message": "Message is too long."
        }, 400

    try:
        exchange_id = int(exchange_id)
    except (ValueError, TypeError):
        return {
            "status": "error",
            "message": "Invalid exchange ID."
        }, 400

    exchange, error = get_accepted_exchange(
        exchange_id,
        current_user_id
    )

    if error:
        status_code = 404 if error == "Exchange not found." else 403

        return {
            "status": "error",
            "message": error
        }, status_code

    # Determine the recipient
    receiver_id = (
        exchange.receiver_id
        if exchange.requester_id == current_user_id
        else exchange.requester_id
    )

    # Get sender details
    sender = db.session.get(User, current_user_id)

    if not sender:
        return {
            "status": "error",
            "message": "Sender account not found."
        }, 404

    # Create message
    new_message = Message(
        sender_id=current_user_id,
        receiver_id=receiver_id,
        exchange_id=exchange_id,
        message=message_text,
        is_read=False
    )

    # Create notification for recipient
    new_notification = Notification(
        user_id=receiver_id,
        type="message",
        title="New Message",
        message=f"{sender.full_name} sent you a message.",
        is_read=False
    )

    # Save both records
    from datetime import datetime, timezone

    exchange.updated_at = datetime.now(timezone.utc)

    try:
        db.session.add(new_message)
        db.session.add(new_notification)
        db.session.commit()

        return {
            "status": "success",
            "message": "Message sent and notification created successfully.",
            "data": message_to_dict(new_message)
        }, 201

    except Exception:
        db.session.rollback()

        return {
            "status": "error",
            "message": "Unable to send message. Please try again."
        }, 500


# MARK A RECEIVED MESSAGE AS READ
@message_bp.route("/<int:message_id>/read", methods=["PATCH"])
@jwt_required()
def mark_message_read(message_id):

    current_user_id = int(get_jwt_identity())

    message = db.session.get(Message, message_id)

    if not message:
        return {
            "status": "error",
            "message": "Message not found."
        }, 404

    if message.receiver_id != current_user_id:
        return {
            "status": "error",
            "message": "You cannot mark another user's message as read."
        }, 403

    exchange, error = get_accepted_exchange(
        message.exchange_id,
        current_user_id
    )

    if error:
        return {
            "status": "error",
            "message": error
        }, 403

    message.is_read = True

    db.session.commit()

    return {
        "status": "success",
        "message": "Message marked as read."
    }, 200
