
from flask import Blueprint
from flask_jwt_extended import jwt_required, get_jwt_identity

from .. import db
from ..models import Notification


notification_bp = Blueprint("notifications", __name__)


# GET ALL NOTIFICATIONS FOR LOGGED-IN USER
@notification_bp.route("/", methods=["GET"])
@jwt_required()
def get_notifications():

    current_user_id = int(get_jwt_identity())

    notifications = (
        Notification.query
        .filter_by(user_id=current_user_id)
        .order_by(
            Notification.created_at.desc(),
            Notification.id.desc()
        )
        .all()
    )

    unread_count = sum(
        1 for notification in notifications
        if not notification.is_read
    )

    return {
        "status": "success",
        "count": len(notifications),
        "unread_count": unread_count,
        "notifications": [
            notification.to_dict()
            for notification in notifications
        ]
    }, 200


# GET UNREAD NOTIFICATION COUNT
@notification_bp.route("/unread-count", methods=["GET"])
@jwt_required()
def get_unread_count():

    current_user_id = int(get_jwt_identity())

    count = Notification.query.filter_by(
        user_id=current_user_id,
        is_read=False
    ).count()

    return {
        "status": "success",
        "unread_count": count
    }, 200


# MARK ONE NOTIFICATION AS READ
@notification_bp.route("/<int:notification_id>/read", methods=["PATCH"])
@jwt_required()
def mark_notification_read(notification_id):

    current_user_id = int(get_jwt_identity())

    notification = db.session.get(
        Notification,
        notification_id
    )

    if not notification:
        return {
            "status": "error",
            "message": "Notification not found."
        }, 404

    if notification.user_id != current_user_id:
        return {
            "status": "error",
            "message": "You cannot update another user's notification."
        }, 403

    notification.is_read = True

    db.session.commit()

    return {
        "status": "success",
        "message": "Notification marked as read."
    }, 200


# MARK ALL NOTIFICATIONS AS READ
@notification_bp.route("/read-all", methods=["PATCH"])
@jwt_required()
def mark_all_notifications_read():

    current_user_id = int(get_jwt_identity())

    Notification.query.filter_by(
        user_id=current_user_id,
        is_read=False
    ).update(
        {"is_read": True},
        synchronize_session=False
    )

    db.session.commit()

    return {
        "status": "success",
        "message": "All notifications marked as read."
    }, 200


# DELETE ONE NOTIFICATION
@notification_bp.route("/<int:notification_id>", methods=["DELETE"])
@jwt_required()
def delete_notification(notification_id):

    current_user_id = int(get_jwt_identity())

    notification = db.session.get(
        Notification,
        notification_id
    )

    if not notification:
        return {
            "status": "error",
            "message": "Notification not found."
        }, 404

    if notification.user_id != current_user_id:
        return {
            "status": "error",
            "message": "You cannot delete another user's notification."
        }, 403

    db.session.delete(notification)
    db.session.commit()

    return {
        "status": "success",
        "message": "Notification deleted successfully."
    }, 200
