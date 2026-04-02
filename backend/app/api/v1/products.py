import uuid
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func, or_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from app.db.engine import get_db
from app.db.models.user import User
from app.db.models.product import Product, ProductCategory, ProductVariant, ProductStoneDetail
from app.api.deps import get_current_user, require_role
from app.core.audit import log_audit
from app.schemas.product import (
    ProductCreate, ProductUpdate, ProductResponse, ProductListResponse,
    ProductCategoryCreate, ProductCategoryResponse,
)

router = APIRouter(prefix="/products", tags=["Products"])


@router.get("/", response_model=ProductListResponse)
async def list_products(
    category_id: uuid.UUID | None = None,
    status: str | None = None,
    search: str | None = None,
    is_active: bool | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = select(Product).where(Product.tenant_id == current_user.tenant_id)
    if category_id:
        query = query.where(Product.category_id == category_id)
    if status:
        query = query.where(Product.status == status)
    if is_active is not None:
        query = query.where(Product.is_active == is_active)
    if search:
        query = query.where(
            or_(Product.product_name.ilike(f"%{search}%"), Product.design_code.ilike(f"%{search}%"))
        )

    count_q = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_q)).scalar() or 0

    query = query.order_by(Product.product_name).offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(query)
    items = [ProductResponse.model_validate(p) for p in result.scalars().all()]

    return ProductListResponse(items=items, total=total, page=page, page_size=page_size)


@router.get("/{product_id}")
async def get_product_detail(
    product_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Product).where(
            Product.id == product_id, Product.tenant_id == current_user.tenant_id
        ).options(
            selectinload(Product.variants),
            selectinload(Product.stone_details),
            selectinload(Product.category),
        )
    )
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    return {
        "id": str(product.id),
        "design_code": product.design_code,
        "product_name": product.product_name,
        "category": {"id": str(product.category.id), "name": product.category.name} if product.category else None,
        "occasion": product.occasion,
        "gender": product.gender,
        "description": product.description,
        "image_url": product.image_url,
        "is_active": product.is_active,
        "is_sellable": product.is_sellable,
        "status": product.status,
        "variants": [
            {
                "id": str(v.id),
                "variant_sku": v.variant_sku,
                "karat": v.karat,
                "metal_type": v.metal_type,
                "gross_weight_gm": float(v.gross_weight_gm or 0),
                "gold_amount": float(v.gold_amount or 0),
                "diamond_quality": v.diamond_quality,
                "total_carats": float(v.total_carats or 0),
                "diamond_amount": float(v.diamond_amount or 0),
                "making_charges": float(v.making_charges or 0),
                "base_price": float(v.base_price or 0),
                "selling_price": float(v.selling_price or 0),
            }
            for v in product.variants
        ],
        "stone_details": [
            {
                "id": str(s.id),
                "stone_type": s.stone_type,
                "pieces": s.pieces,
                "stone_shape": s.stone_shape,
                "carats_total": float(s.carats_total or 0),
                "clarity": s.clarity,
                "color": s.color,
                "rate_per_carat": float(s.rate_per_carat or 0),
            }
            for s in product.stone_details
        ],
    }


@router.post("/", response_model=ProductResponse)
async def create_product(
    req: ProductCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    product = Product(
        tenant_id=current_user.tenant_id,
        design_code=req.design_code,
        product_name=req.product_name,
        category_id=req.category_id,
        occasion=req.occasion,
        gender=req.gender,
        description=req.description,
        unit_of_measure=req.unit_of_measure,
        image_url=req.image_url,
        is_sellable=req.is_sellable,
        launch_date=req.launch_date,
        status=req.status,
        created_by=current_user.id,
    )
    db.add(product)
    await db.flush()
    await db.refresh(product)
    await log_audit(db, current_user.tenant_id, current_user.id, "create", "product", product.id)
    return ProductResponse.model_validate(product)


@router.put("/{product_id}", response_model=ProductResponse)
async def update_product(
    product_id: uuid.UUID,
    req: ProductUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    result = await db.execute(
        select(Product).where(Product.id == product_id, Product.tenant_id == current_user.tenant_id)
    )
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    update_data = req.model_dump(exclude_unset=True)
    old_values = {k: getattr(product, k) for k in update_data}
    for k, v in update_data.items():
        setattr(product, k, v)

    await log_audit(db, current_user.tenant_id, current_user.id, "update", "product", product.id, old_values, update_data)
    await db.refresh(product)
    return ProductResponse.model_validate(product)


# Categories
@router.get("/categories/list")
async def list_categories(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(ProductCategory).where(ProductCategory.tenant_id == current_user.tenant_id).order_by(ProductCategory.name)
    )
    return [ProductCategoryResponse.model_validate(c) for c in result.scalars().all()]


@router.post("/categories", response_model=ProductCategoryResponse)
async def create_category(
    req: ProductCategoryCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("sales_manager", "sales_director", "admin")),
):
    cat = ProductCategory(
        tenant_id=current_user.tenant_id,
        name=req.name,
        parent_category_id=req.parent_category_id,
    )
    db.add(cat)
    await db.flush()
    await db.refresh(cat)
    return ProductCategoryResponse.model_validate(cat)
