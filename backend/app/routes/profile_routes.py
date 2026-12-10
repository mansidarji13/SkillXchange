import os
import uuid

from flask import (
    Blueprint,
    request,
    current_app,
    send_from_directory
)

from werkzeug.utils import secure_filename
from flask_jwt_extended import jwt_required, get_jwt_identity

from .. import db
from ..models import User, Profile, Skill, UserSkill


profile_bp = Blueprint("profile", __name__)
# Profile image upload settings
ALLOWED_IMAGE_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}
MAX_IMAGE_SIZE = 5 * 1024 * 1024  # 5 MB


def get_profile_upload_folder():
    folder = os.path.join(
        current_app.root_path,
        "uploads",
        "profile_images"
    )

    os.makedirs(folder, exist_ok=True)
    return folder

# UPLOAD PROFILE IMAGE
@profile_bp.route("/me/image", methods=["POST"])
@jwt_required()
def upload_profile_image():

    user_id = int(get_jwt_identity())

    profile = Profile.query.filter_by(
        user_id=user_id
    ).first()

    if not profile:
        return {
            "status": "error",
            "message": "Profile not found."
        }, 404

    if "image" not in request.files:
        return {
            "status": "error",
            "message": "Please select an image."
        }, 400

    image = request.files["image"]

    if not image.filename:
        return {
            "status": "error",
            "message": "No image selected."
        }, 400

    filename = secure_filename(image.filename)

    extension = filename.rsplit(".", 1)[-1].lower()

    if "." not in filename or extension not in ALLOWED_IMAGE_EXTENSIONS:
        return {
            "status": "error",
            "message": "Only PNG, JPG, JPEG and WEBP images are allowed."
        }, 400

    image_data = image.read()

    if len(image_data) > MAX_IMAGE_SIZE:
        return {
            "status": "error",
            "message": "Image size must not exceed 5 MB."
        }, 400

    if not image_data:
        return {
            "status": "error",
            "message": "The selected image is empty."
        }, 400

    folder = get_profile_upload_folder()

    new_filename = f"{user_id}_{uuid.uuid4().hex}.{extension}"

    image_path = os.path.join(folder, new_filename)

    with open(image_path, "wb") as file:
        file.write(image_data)

    profile.profile_image = f"/api/profile/uploads/{new_filename}"

    db.session.commit()

    return {
        "status": "success",
        "message": "Profile picture uploaded successfully.",
        "profile_image": profile.profile_image
    }, 200


# SERVE PROFILE IMAGES
@profile_bp.route("/uploads/<filename>", methods=["GET"])
def serve_profile_image(filename):

    return send_from_directory(
        get_profile_upload_folder(),
        filename
    )

def sync_user_skills(user_id, skill_names, skill_type):
    """
    Synchronize a user's teaching or learning skills
    with the skills and user_skills tables.
    """

    # Convert comma-separated skills into a clean list
    skill_names = [
        name.strip()
        for name in (skill_names or "").split(",")
        if name.strip()
    ]

    # Remove duplicate names
    skill_names = list(dict.fromkeys(
        name.lower() for name in skill_names
    ))

    # Remove previous records of this skill type
    UserSkill.query.filter_by(
        user_id=user_id,
        skill_type=skill_type
    ).delete(synchronize_session=False)

    for name in skill_names:

        # Find existing skill, ignoring letter case
        skill = Skill.query.filter(
            db.func.lower(Skill.name) == name
        ).first()

        # Create skill if it doesn't exist
        if not skill:
            skill = Skill(name=name.title())
            db.session.add(skill)
            db.session.flush()

        # Connect user with the skill
        user_skill = UserSkill(
            user_id=user_id,
            skill_id=skill.id,
            skill_type=skill_type
        )

        db.session.add(user_skill)


# GET ALL PROFILES
@profile_bp.route("/", methods=["GET"])
def get_profiles():
    profiles = Profile.query.all()

    return {
        "status": "success",
        "profiles": [profile.to_dict() for profile in profiles]
    }


# GET LOGGED-IN USER PROFILE
@profile_bp.route("/me/", methods=["GET"])
@jwt_required()
def get_my_profile():
    user_id = get_jwt_identity()

    profile = Profile.query.filter_by(
        user_id=int(user_id)
    ).first()

    if not profile:
        return {
            "status": "error",
            "message": "Profile not found"
        }, 404

    return {
        "status": "success",
        "profile": profile.to_dict()
    }


# GET ONE PROFILE
@profile_bp.route("/<int:profile_id>", methods=["GET"])
def get_profile(profile_id):
    profile = Profile.query.get(profile_id)

    if not profile:
        return {
            "status": "error",
            "message": "Profile not found"
        }, 404

    return {
        "status": "success",
        "profile": profile.to_dict()
    }


# CREATE PROFILE
@profile_bp.route("/", methods=["POST"])
def create_profile():
    data = request.get_json()

    if not data:
        return {
            "status": "error",
            "message": "Request body is required"
        }, 400

    required_fields = ["full_name", "email"]

    for field in required_fields:
        if not data.get(field):
            return {
                "status": "error",
                "message": f"{field} is required"
            }, 400

    existing_profile = Profile.query.filter_by(
        email=data["email"]
    ).first()

    if existing_profile:
        return {
            "status": "error",
            "message": "A profile with this email already exists"
        }, 409

    profile = Profile(
        full_name=data["full_name"],
        email=data["email"],
        role=data.get("role", "Learner"),
        bio=data.get("bio"),
        location=data.get("location"),
        availability=data.get("availability"),
        learning_mode=data.get("learning_mode"),
        skills_to_learn=data.get("skills_to_learn"),
        skills_to_teach=data.get("skills_to_teach"),
        profile_image=data.get("profile_image"),
    )

    db.session.add(profile)
    db.session.commit()

    return {
        "status": "success",
        "message": "Profile created successfully",
        "profile": profile.to_dict()
    }, 201


# UPDATE LOGGED-IN USER PROFILE
@profile_bp.route("/me/", methods=["PUT"])
@jwt_required()
def update_my_profile():
    user_id = get_jwt_identity()

    user = User.query.get(int(user_id))

    if not user:
        return {
            "status": "error",
            "message": "User not found"
        }, 404

    profile = Profile.query.filter_by(
        user_id=int(user_id)
    ).first()

    if not profile:
        return {
            "status": "error",
            "message": "Profile not found"
        }, 404

    data = request.get_json()

    if not data:
        return {
            "status": "error",
            "message": "Request body is required"
        }, 400

    # Check email uniqueness
    if "email" in data:
        new_email = data["email"].strip()

        if not new_email:
            return {
                "status": "error",
                "message": "Email is required"
            }, 400

        # Check users table
        existing_user = User.query.filter(
            User.email == new_email,
            User.id != user.id
        ).first()

        if existing_user:
            return {
                "status": "error",
                "message": "An account with this email already exists"
            }, 409

        # Check profiles table
        existing_profile = Profile.query.filter(
            Profile.email == new_email,
            Profile.id != profile.id
        ).first()

        if existing_profile:
            return {
                "status": "error",
                "message": "A profile with this email already exists"
            }, 409

        # Keep User and Profile email synchronized
        user.email = new_email
        profile.email = new_email

    if "full_name" in data:
        profile.full_name = data["full_name"]

        # Keep User name synchronized too
        user.full_name = data["full_name"]

    if "role" in data:
        profile.role = data["role"]

        # Keep User role synchronized too
        user.role = data["role"]

    if "bio" in data:
        profile.bio = data["bio"]

    if "location" in data:
        profile.location = data["location"]

    if "availability" in data:
        profile.availability = data["availability"]

    if "learning_mode" in data:
        profile.learning_mode = data["learning_mode"]

    if "skills_to_learn" in data:
        profile.skills_to_learn = data["skills_to_learn"]

        sync_user_skills(
            user_id,
            data["skills_to_learn"],
            "learn"
        )

    if "skills_to_teach" in data:
        profile.skills_to_teach = data["skills_to_teach"]

        sync_user_skills(
            user_id,
            data["skills_to_teach"],
            "teach"
        )

    if "profile_image" in data:
        profile.profile_image = data["profile_image"]

    db.session.commit()

    return {
        "status": "success",
        "message": "Profile updated successfully",
        "profile": profile.to_dict()
    }


# UPDATE ONE PROFILE BY ID
@profile_bp.route("/<int:profile_id>", methods=["PUT"])
def update_profile(profile_id):
    profile = Profile.query.get(profile_id)

    if not profile:
        return {
            "status": "error",
            "message": "Profile not found"
        }, 404

    data = request.get_json()

    if not data:
        return {
            "status": "error",
            "message": "Request body is required"
        }, 400

    if "email" in data:
        existing_profile = Profile.query.filter(
            Profile.email == data["email"],
            Profile.id != profile_id
        ).first()

        if existing_profile:
            return {
                "status": "error",
                "message": "A profile with this email already exists"
            }, 409

    if "full_name" in data:
        profile.full_name = data["full_name"]

    if "email" in data:
        profile.email = data["email"]

    if "role" in data:
        profile.role = data["role"]

    if "bio" in data:
        profile.bio = data["bio"]

    if "location" in data:
        profile.location = data["location"]

    if "skills_to_learn" in data:
        profile.skills_to_learn = data["skills_to_learn"]

    if "skills_to_teach" in data:
        profile.skills_to_teach = data["skills_to_teach"]

    if "profile_image" in data:
        profile.profile_image = data["profile_image"]

    db.session.commit()

    return {
        "status": "success",
        "message": "Profile updated successfully",
        "profile": profile.to_dict()
    }


# DELETE PROFILE
@profile_bp.route("/<int:profile_id>", methods=["DELETE"])
def delete_profile(profile_id):
    profile = Profile.query.get(profile_id)

    if not profile:
        return {
            "status": "error",
            "message": "Profile not found"
        }, 404

    db.session.delete(profile)
    db.session.commit()

    return {
        "status": "success",
        "message": "Profile deleted successfully"
    }