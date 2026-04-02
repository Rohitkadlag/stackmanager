from enum import Enum
from functools import wraps
from fastapi import HTTPException, status


class Role(str, Enum):
    ADMIN = "admin"
    SALES_DIRECTOR = "sales_director"
    SALES_MANAGER = "sales_manager"
    SALES_HUNTER = "sales_hunter"


# Role hierarchy: higher roles inherit lower role permissions
ROLE_HIERARCHY = {
    Role.ADMIN: 4,
    Role.SALES_DIRECTOR: 3,
    Role.SALES_MANAGER: 2,
    Role.SALES_HUNTER: 1,
}

# Permission definitions per action
PERMISSIONS = {
    # Lead management
    "leads:view_own": [Role.SALES_HUNTER, Role.SALES_MANAGER, Role.SALES_DIRECTOR, Role.ADMIN],
    "leads:view_team": [Role.SALES_MANAGER, Role.SALES_DIRECTOR, Role.ADMIN],
    "leads:assign": [Role.SALES_MANAGER, Role.SALES_DIRECTOR, Role.ADMIN],
    "leads:reassign": [Role.SALES_MANAGER, Role.SALES_DIRECTOR, Role.ADMIN],
    "leads:create": [Role.SALES_HUNTER, Role.SALES_MANAGER, Role.SALES_DIRECTOR, Role.ADMIN],
    # Order management
    "orders:create": [Role.SALES_HUNTER, Role.SALES_MANAGER, Role.ADMIN],
    "orders:approve": [Role.SALES_MANAGER, Role.SALES_DIRECTOR, Role.ADMIN],
    "orders:view_team": [Role.SALES_MANAGER, Role.SALES_DIRECTOR, Role.ADMIN],
    # Hunter management
    "hunters:view": [Role.SALES_MANAGER, Role.SALES_DIRECTOR, Role.ADMIN],
    "hunters:manage": [Role.SALES_MANAGER, Role.SALES_DIRECTOR, Role.ADMIN],
    # Territory management
    "territories:manage": [Role.SALES_MANAGER, Role.SALES_DIRECTOR, Role.ADMIN],
    # Product catalog
    "products:view": [Role.SALES_HUNTER, Role.SALES_MANAGER, Role.SALES_DIRECTOR, Role.ADMIN],
    "products:create": [Role.SALES_MANAGER, Role.SALES_DIRECTOR, Role.ADMIN],
    "products:edit": [Role.SALES_MANAGER, Role.SALES_DIRECTOR, Role.ADMIN],
    # Pricing
    "pricing:view": [Role.SALES_MANAGER, Role.SALES_DIRECTOR, Role.ADMIN],
    "pricing:manage": [Role.SALES_MANAGER, Role.SALES_DIRECTOR, Role.ADMIN],
    # Analytics
    "analytics:view": [Role.SALES_MANAGER, Role.SALES_DIRECTOR, Role.ADMIN],
    "analytics:view_limited": [Role.SALES_HUNTER],
    # Admin
    "users:manage": [Role.ADMIN],
    "audit:view": [Role.SALES_MANAGER, Role.SALES_DIRECTOR, Role.ADMIN],
    "export:data": [Role.SALES_MANAGER, Role.SALES_DIRECTOR, Role.ADMIN],
}


def check_permission(user_role: str, permission: str) -> bool:
    allowed_roles = PERMISSIONS.get(permission, [])
    return user_role in [r.value for r in allowed_roles]


def require_permission(permission: str):
    """FastAPI dependency that checks if the current user has the required permission."""
    def checker(current_user=None):
        if current_user is None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED)
        if not check_permission(current_user.role, permission):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Insufficient permissions: {permission} required",
            )
        return current_user
    return checker
