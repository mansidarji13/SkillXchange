
from datetime import timezone

from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy.exc import IntegrityError

from .. import db
from ..models import Review, Session


review_bp = Blueprint("reviews", __name__)


def review_to_dict(review):
    return {
        "id": review.id,
        "session_id": review.session_id,
        "reviewer_id": review.reviewer_id,
        "reviewer_name": review.reviewer.full_name,
        "reviewee_id": review.reviewee_id,
        "reviewee_name": review.reviewee.full_name,
        "rating": review.rating,
        "comment": review.comment,
        "created_at": (
            review.created_at.replace(tzinfo=timezone.utc).isoformat()
            if review.created_at else None
        )
    }


# SUBMIT A REVIEW FOR A COMPLETED SESSION
@review_bp.route("/", methods=["POST"])
@jwt_required()
def create_review():
    current_user_id = int(get_jwt_identity())
    data = request.get_json() or {}

    session_id = data.get("session_id")
    rating = data.get("rating")
    comment = data.get("comment", "")

    if not session_id or rating is None:
        return {
            "status": "error",
            "message": "Session ID and rating are required."
        }, 400

    try:
        session_id = int(session_id)

        if isinstance(rating, bool):
            raise ValueError

        rating = int(rating)

    except (ValueError, TypeError):
        return {
            "status": "error",
            "message": "Invalid session ID or rating."
        }, 400

    if rating < 1 or rating > 5:
        return {
            "status": "error",
            "message": "Rating must be between 1 and 5."
        }, 400

    if not isinstance(comment, str):
        return {
            "status": "error",
            "message": "Comment must be text."
        }, 400

    comment = comment.strip()

    if len(comment) > 2000:
        return {
            "status": "error",
            "message": "Comment cannot exceed 2000 characters."
        }, 400

    session = db.session.get(Session, session_id)

    if not session:
        return {
            "status": "error",
            "message": "Session not found."
        }, 404

    if current_user_id not in [
        session.teacher_id,
        session.learner_id
    ]:
        return {
            "status": "error",
            "message": "You are not a participant in this session."
        }, 403

    if session.status != "Completed":
        return {
            "status": "error",
            "message": "You can only review completed sessions."
        }, 400

    # The reviewer can only review the other participant.
    if current_user_id == session.teacher_id:
        reviewee_id = session.learner_id
    else:
        reviewee_id = session.teacher_id

    existing_review = Review.query.filter_by(
        session_id=session_id,
        reviewer_id=current_user_id
    ).first()

    if existing_review:
        return {
            "status": "error",
            "message": "You have already reviewed this session."
        }, 409

    review = Review(
        session_id=session_id,
        reviewer_id=current_user_id,
        reviewee_id=reviewee_id,
        rating=rating,
        comment=comment or None
    )

    try:
        db.session.add(review)
        db.session.commit()

        return {
            "status": "success",
            "message": "Review submitted successfully.",
            "review": review_to_dict(review)
        }, 201

    except IntegrityError:
        db.session.rollback()

        return {
            "status": "error",
            "message": "You have already reviewed this session."
        }, 409

    except Exception:
        db.session.rollback()

        return {
            "status": "error",
            "message": "Unable to submit review."
        }, 500


# GET REVIEWS RECEIVED BY THE LOGGED-IN USER
@review_bp.route("/my", methods=["GET"])
@jwt_required()
def get_my_reviews():
    current_user_id = int(get_jwt_identity())

    reviews = (
        Review.query
        .filter_by(reviewee_id=current_user_id)
        .order_by(Review.created_at.desc())
        .all()
    )

    total_reviews = len(reviews)
    average_rating = (
        round(sum(review.rating for review in reviews) / total_reviews, 1)
        if total_reviews else 0
    )

    return {
        "status": "success",
        "count": total_reviews,
        "average_rating": average_rating,
        "reviews": [
            review_to_dict(review)
            for review in reviews
        ]
    }, 200


# GET REVIEWS FOR A SESSION
@review_bp.route("/session/<int:session_id>", methods=["GET"])
@jwt_required()
def get_session_reviews(session_id):
    current_user_id = int(get_jwt_identity())

    session = db.session.get(Session, session_id)

    if not session:
        return {
            "status": "error",
            "message": "Session not found."
        }, 404

    if current_user_id not in [
        session.teacher_id,
        session.learner_id
    ]:
        return {
            "status": "error",
            "message": "You are not allowed to view these reviews."
        }, 403

    reviews = (
        Review.query
        .filter_by(session_id=session_id)
        .order_by(Review.created_at.desc())
        .all()
    )

    return {
        "status": "success",
        "count": len(reviews),
        "reviews": [
            review_to_dict(review)
            for review in reviews
        ]
    }, 200
