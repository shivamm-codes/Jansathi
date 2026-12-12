from __future__ import annotations

from datetime import date
from enum import Enum
from typing import Dict, List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field
from typing import Any, Dict, List, Literal, Optional

# -----------------------------
# Dataset Models (scheme.schema.json)
# -----------------------------

class LocalizedName(BaseModel):
    en: str
    or_: Optional[str] = Field(default=None, alias="or")
    hi: Optional[str] = None

    model_config = ConfigDict(populate_by_name=True)


class AgeCutoffRules(BaseModel):
    financial_year: Optional[str] = None
    qualifying_date: Optional[date] = None
    earliest_dob: Optional[date] = None
    latest_dob: Optional[date] = None
    authoritative_doc: Optional[str] = None
    scheme_end_fy: Optional[str] = None
    benefit_duration_note: Optional[str] = None


class EligibilityRules(BaseModel):
    state_required: Optional[str] = None
    min_age: Optional[int] = None
    max_age: Optional[int] = None
    gender: Literal["any", "female", "male", "transgender"]
    rural_urban: Literal["both", "rural", "urban"]
    max_annual_income_inr: Optional[int] = None
    allowed_occupations: List[str]
    required_all_flags: List[str]
    required_any_flags: List[str]
    age_cutoff_rules: Optional[AgeCutoffRules] = None


class ExclusionRules(BaseModel):
    applies_to_family: bool = False
    exclude_income_tax_payer: bool
    exclude_govt_employee: bool
    exclude_political_or_board_rep: bool = False
    exclude_non_commercial_four_wheeler: bool = False
    max_irrigated_land_acres: Optional[float] = None
    max_non_irrigated_land_acres: Optional[float] = None
    max_existing_monthly_govt_aid_inr: Optional[int] = None
    conflict_scheme_ids: List[str] = Field(default_factory=list)
    eligibility_exceptions: List[str] = Field(default_factory=list)
    exclusion_checklist: List[str] = Field(default_factory=list)


class RequiredDocument(BaseModel):
    doc_code: str
    mandatory: bool
    alternative_doc_codes: List[str] = Field(default_factory=list)


class Scheme(BaseModel):
    scheme_id: str
    name: LocalizedName
    level: Literal["state", "central"]
    category: str
    benefit_summary: str
    grievance_tags: List[str]
    eligibility: EligibilityRules
    exclusions: ExclusionRules
    stackable_with: List[str]
    required_documents: List[RequiredDocument]
    common_rejection_traps: List[str]
    official_url: str
    last_verified: date


# -----------------------------
# Citizen Profile (Tri-State)
# -----------------------------

class CitizenProfile(BaseModel):
    """Tri-state citizen profile: None means 'not provided yet' (never hard-rejected)."""

    state: Optional[str] = None
    age: Optional[int] = None
    dob: Optional[date] = None
    gender: Optional[Literal["female", "male", "transgender"]] = None
    rural_urban: Optional[Literal["rural", "urban"]] = None
    annual_income_inr: Optional[int] = None
    occupation: Optional[str] = None

    # Profile flags matching scheme.schema.json -> $defs.profile_flag
    # True = confirmed yes, False = confirmed no, omitted/None = unknown
    flags: Dict[str, Optional[bool]] = Field(default_factory=dict)

    # Exclusion inputs (tri-state)
    is_income_tax_payer: Optional[bool] = None
    is_govt_employee: Optional[bool] = None
    is_political_or_board_rep: Optional[bool] = None
    owns_private_four_wheeler: Optional[bool] = None
    has_mechanized_agri_equipment: Optional[bool] = None
    irrigated_land_acres: Optional[float] = None
    non_irrigated_land_acres: Optional[float] = None
    existing_monthly_govt_aid_inr: Optional[int] = None
    active_scheme_ids: List[str] = Field(default_factory=list)

    # Carve-out & edge-case signals learned during testing
    # Supported carve_outs:
    #   "asha_anganwadi_honorarium", "outsourced_worker", "ward_member_or_councillor",
    #   "commercial_vehicle_or_tractor", "mts_group_d_class_iv", "pension_under_10000",
    #   "calamity_or_project_displaced", "fra_beneficiary", "inherited_land_post_2019",
    #   "second_child_girl"
    carve_outs: List[str] = Field(default_factory=list)

    # MBPY specific categories:
    #   "old_age_60plus", "widow", "pwd", "unmarried_woman_30plus",
    #   "divorcee_deserted", "transgender", "leprosy_cured", "hiv_aids", "covid_orphan"
    mbpy_categories: List[str] = Field(default_factory=list)
    disability_percent: Optional[int] = None
    prior_micro_loan_repaid: Optional[bool] = None

    # Documents the citizen currently possesses (doc_code values)
    available_docs: List[str] = Field(default_factory=list)
    preferred_language: Literal["en", "or", "hi"] = "en"


# -----------------------------
# Search & Eligibility Outputs
# -----------------------------

class EligibilityStatus(str, Enum):
    ELIGIBLE = "ELIGIBLE"
    LIKELY_ELIGIBLE_VERIFY = "LIKELY_ELIGIBLE_VERIFY"
    ACTION_REQUIRED = "ACTION_REQUIRED"
    CONDITIONAL_EXCEPTION = "CONDITIONAL_EXCEPTION"
    INELIGIBLE = "INELIGIBLE"


class DocumentStatus(BaseModel):
    doc_code: str
    mandatory: bool
    status: Literal["READY", "SATISFIED_BY_ALTERNATIVE", "MISSING_MANDATORY", "OPTIONAL"]
    alternative_doc_codes: List[str] = Field(default_factory=list)
    satisfied_by: Optional[str] = None


class EligibilityEvaluation(BaseModel):
    status: EligibilityStatus
    matched_rules: List[str] = Field(default_factory=list)
    hard_fail_reasons: List[str] = Field(default_factory=list)
    verification_checklist: List[str] = Field(default_factory=list)
    action_items: List[str] = Field(default_factory=list)
    applied_exceptions: List[str] = Field(default_factory=list)
    special_notes: List[str] = Field(default_factory=list)
    document_readiness: List[DocumentStatus] = Field(default_factory=list)


class StackableRecommendation(BaseModel):
    scheme_id: str
    name_en: str
    benefit_summary: str


class SchemeSearchResult(BaseModel):
    scheme_id: str
    name: LocalizedName
    level: str
    category: str
    benefit_summary: str
    official_url: str
    last_verified: date
    relevance_score: float
    semantic_score: float
    lexical_score: float
    eligibility: EligibilityEvaluation
    stackable_recommendations: List[StackableRecommendation] = Field(default_factory=list)
    common_rejection_traps: List[str] = Field(default_factory=list)
    exclusion_checklist: List[str] = Field(default_factory=list)
    eligibility_exceptions: List[str] = Field(default_factory=list)


class SearchResponse(BaseModel):
    query: str
    inferred_profile: CitizenProfile
    results: List[SchemeSearchResult]
    excluded_schemes: List[SchemeSearchResult] = Field(default_factory=list)
    ai_summary: Optional[str] = None
    prune_receipt: Optional[Dict[str, Any]] = None
    prune_raw_metadata: Optional[Dict[str, Any]] = None