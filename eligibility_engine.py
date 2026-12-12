from __future__ import annotations

from typing import Dict, List, Optional

from models import (
    CitizenProfile,
    DocumentStatus,
    EligibilityEvaluation,
    EligibilityStatus,
    Scheme,
)


# Human-readable prompts when a required flag is unknown (None)
FLAG_LABELS: Dict[str, str] = {
    "has_ration_card_nfsa_sfss": "Valid NFSA/SFSS Ration Card",
    "has_bpl_card": "BPL Card",
    "owns_agricultural_land": "Owns cultivable agricultural land",
    "owns_pucca_house": "Lives in a pucca house",
    "has_aadhaar_dbt_bank": "Single-holder Aadhaar-seeded DBT bank account",
    "is_widow": "Widow status",
    "has_udid_disability": "Benchmark disability (40%+ UDID/PwD certificate)",
    "is_pregnant_or_lactating": "Pregnant or lactating mother",
    "is_cm_kisan_child": "Child of an eligible CM-KISAN beneficiary",
    "has_eshram_card": "e-Shram Card",
    "has_bocw_card": "BOCW Construction Worker Card",
    "has_ulb_vending_cert": "ULB/TVC Vending Certificate, SRN, or portal-generated LoR",
    "has_electricity_connection": "Electricity connection",
    "has_qhei_admission": "Admission in a qualifying higher education institute",
    "is_sc_st": "SC/ST category",
}

# Fixable banking/operational flags that should trigger ACTION_REQUIRED rather than INELIGIBLE
FIXABLE_PREREQUISITE_FLAGS = {"has_aadhaar_dbt_bank"}


class EligibilityEngine:
    """Deterministic tri-state eligibility & carve-out engine for JanSathi."""

    def evaluate(self, scheme: Scheme, profile: CitizenProfile) -> EligibilityEvaluation:
        rules = scheme.eligibility
        excl = scheme.exclusions

        matched: List[str] = []
        hard_fails: List[str] = []
        verify: List[str] = []
        actions: List[str] = []
        applied_exceptions: List[str] = []
        notes: List[str] = []

        # 1. State / Domicile check
        if rules.state_required:
            if profile.state is None:
                verify.append(f"Must be a permanent resident/domicile of {rules.state_required}.")
            elif profile.state.strip().lower() != rules.state_required.strip().lower():
                hard_fails.append(
                    f"Scheme is restricted to {rules.state_required} residents (profile state: {profile.state})."
                )
            else:
                matched.append(f"Resident of {rules.state_required}.")

        # 2. Gender check
        if rules.gender != "any":
            if profile.gender is None:
                verify.append(f"Applicant gender must be {rules.gender}.")
            elif profile.gender != rules.gender:
                hard_fails.append(f"Restricted to {rules.gender} applicants (profile: {profile.gender}).")
            else:
                matched.append(f"Gender matches ({rules.gender}).")

        # 3. Rural / Urban check
        if rules.rural_urban != "both":
            if profile.rural_urban is None:
                verify.append(f"Applicable strictly to {rules.rural_urban} areas.")
            elif profile.rural_urban != rules.rural_urban:
                hard_fails.append(
                    f"Restricted to {rules.rural_urban} residents (profile: {profile.rural_urban})."
                )
            else:
                matched.append(f"Area type matches ({rules.rural_urban}).")

        # 4. Exact DOB cutoff rules (Subhadra Yojana) OR integer min/max age
        cutoff = rules.age_cutoff_rules
        if cutoff and profile.dob is not None:
            if cutoff.earliest_dob and profile.dob < cutoff.earliest_dob:
                hard_fails.append(
                    f"DOB {profile.dob} is earlier than cutoff {cutoff.earliest_dob} "
                    f"(60+ by qualifying date {cutoff.qualifying_date}; Aadhaar DOB is final)."
                )
            elif cutoff.latest_dob and profile.dob > cutoff.latest_dob:
                hard_fails.append(
                    f"DOB {profile.dob} is after cutoff {cutoff.latest_dob} "
                    f"(under 21 on qualifying date {cutoff.qualifying_date}; Aadhaar DOB is final)."
                )
            else:
                matched.append(
                    f"DOB {profile.dob} falls within FY {cutoff.financial_year} cutoff "
                    f"({cutoff.earliest_dob} to {cutoff.latest_dob})."
                )
                if cutoff.benefit_duration_note:
                    notes.append(cutoff.benefit_duration_note)
        else:
            if rules.min_age is not None or rules.max_age is not None:
                if profile.age is None:
                    window = f"{rules.min_age or 0}–{rules.max_age or 'any'} years"
                    verify.append(f"Verify age falls within {window}.")
                    if cutoff:
                        notes.append(
                            f"Exact FY {cutoff.financial_year} DOB window: "
                            f"{cutoff.earliest_dob} to {cutoff.latest_dob} (Aadhaar DOB is final)."
                        )
                else:
                    if rules.min_age is not None and profile.age < rules.min_age:
                        hard_fails.append(f"Age {profile.age} is below minimum {rules.min_age}.")
                    elif rules.max_age is not None and profile.age > rules.max_age:
                        hard_fails.append(f"Age {profile.age} exceeds maximum {rules.max_age}.")
                    else:
                        matched.append(f"Age {profile.age} is within eligible range.")
                        if cutoff:
                            notes.append(
                                f"Confirm exact Aadhaar DOB lies between {cutoff.earliest_dob} "
                                f"and {cutoff.latest_dob} for FY {cutoff.financial_year}."
                            )

        # 5. Occupation check
        if "any" not in rules.allowed_occupations:
            if profile.occupation is None:
                allowed = ", ".join(rules.allowed_occupations)
                verify.append(f"Must belong to an eligible occupation: {allowed}.")
            elif profile.occupation not in rules.allowed_occupations:
                hard_fails.append(
                    f"Occupation '{profile.occupation}' not in allowed list ({', '.join(rules.allowed_occupations)})."
                )
            else:
                matched.append(f"Occupation matches ({profile.occupation}).")

        # 6. Annual income check (with PMMVY 2.0 10-criteria carve-out)
        if rules.max_annual_income_inr is not None:
            if profile.annual_income_inr is None:
                verify.append(f"Confirm annual family income is within ₹{rules.max_annual_income_inr:,}.")
            elif profile.annual_income_inr > rules.max_annual_income_inr:
                if scheme.scheme_id == "central_pmmvy" and self._has_pmmvy_disadvantaged_flag(profile):
                    applied_exceptions.append(
                        "PMMVY 2.0 carve-out: Qualifies via one of the 10 disadvantaged criteria "
                        "(e.g., SC/ST, PwD, BPL, e-Shram, AWW/ASHA) despite income input."
                    )
                else:
                    hard_fails.append(
                        f"Annual income ₹{profile.annual_income_inr:,} exceeds limit "
                        f"₹{rules.max_annual_income_inr:,}."
                    )
            else:
                matched.append(
                    f"Annual income ₹{profile.annual_income_inr:,} is within ₹{rules.max_annual_income_inr:,}."
                )

        # 7. required_all_flags (tri-state + scheme-specific carve-outs)
        for flag in rules.required_all_flags:
            val = profile.flags.get(flag)
            label = FLAG_LABELS.get(flag, flag)
            if val is True:
                matched.append(f"Confirmed: {label}.")
            elif val is False:
                if flag in FIXABLE_PREREQUISITE_FLAGS:
                    actions.append(
                        f"Action needed before applying: Set up a {label} (avoid joint/loan accounts)."
                    )
                elif scheme.scheme_id == "odisha_pmjay_gjay" and flag == "has_ration_card_nfsa_sfss":
                    applied_exceptions.append(
                        "PMJAY-GJAY carve-out: Without an NFSA/SFSS Ration Card you are ineligible for "
                        "cashless private hospital coverage (₹5L/₹10L), but ALL Odisha residents still get "
                        "unlimited free care at Odisha Government health facilities."
                    )
                else:
                    hard_fails.append(f"Missing mandatory eligibility condition: {label}.")
            else:
                verify.append(f"Confirm: {label}.")

        # 8. required_any_flags (ignored when empty, per scheme.schema.json)
        if rules.required_any_flags:
            any_values = [profile.flags.get(f) for f in rules.required_any_flags]
            if any(v is True for v in any_values):
                present = [FLAG_LABELS.get(f, f) for f in rules.required_any_flags if profile.flags.get(f) is True]
                matched.append(f"Satisfies qualifying category: {', '.join(present)}.")
            elif all(v is False for v in any_values):
                # Scheme-specific carve-outs before hard-failing
                if (
                    scheme.scheme_id == "central_pmmvy"
                    and (
                        (profile.annual_income_inr is not None and profile.annual_income_inr < 800000)
                        or "asha_anganwadi_honorarium" in profile.carve_outs
                    )
                ):
                    matched.append(
                        "Satisfies PMMVY 2.0 disadvantaged category via net family income < ₹8 lakh/year or AWW/ASHA status."
                    )
                elif (
                    scheme.scheme_id == "odisha_subhadra_yojana"
                    and profile.annual_income_inr is not None
                    and profile.annual_income_inr <= 250000
                ):
                    applied_exceptions.append(
                        "Subhadra fallback: Without an NFSA/SFSS Ration Card, an Income Certificate "
                        "confirming family income <= ₹2.5 lakh/year is accepted."
                    )
                else:
                    labels = ", ".join(FLAG_LABELS.get(f, f) for f in rules.required_any_flags)
                    hard_fails.append(f"Must satisfy at least one of: {labels}.")
            else:
                # Some flags are unknown (None)
                if (
                    scheme.scheme_id == "central_pmmvy"
                    and profile.annual_income_inr is not None
                    and profile.annual_income_inr < 800000
                ):
                    matched.append("Qualifies for PMMVY 2.0 via annual family income < ₹8,00,000.")
                else:
                    labels = ", ".join(FLAG_LABELS.get(f, f) for f in rules.required_any_flags)
                    verify.append(f"Confirm at least one applies: {labels}.")

        # 9. Scheme-Specific Domain Rules (MBPY 9 categories, AGJ pucca house, PMMVY 2nd girl)
        self._apply_scheme_specific_rules(scheme, profile, matched, hard_fails, verify, applied_exceptions, notes)

        # 10. Exclusions + Carve-Out Guards
        self._evaluate_exclusions(scheme, profile, hard_fails, verify, applied_exceptions)

        # 11. Document Readiness (with alternative_doc_codes resolution)
        doc_readiness = self._evaluate_documents(scheme, profile)

        # 12. Determine Final Tri-State Eligibility Status
        if hard_fails:
            status = EligibilityStatus.INELIGIBLE
        elif applied_exceptions:
            status = EligibilityStatus.CONDITIONAL_EXCEPTION
        elif actions:
            status = EligibilityStatus.ACTION_REQUIRED
        elif verify:
            status = EligibilityStatus.LIKELY_ELIGIBLE_VERIFY
        else:
            status = EligibilityStatus.ELIGIBLE

        return EligibilityEvaluation(
            status=status,
            matched_rules=matched,
            hard_fail_reasons=hard_fails,
            verification_checklist=verify,
            action_items=actions,
            applied_exceptions=applied_exceptions,
            special_notes=notes,
            document_readiness=doc_readiness,
        )

    def _has_pmmvy_disadvantaged_flag(self, profile: CitizenProfile) -> bool:
        pmmvy_flags = ("is_sc_st", "has_udid_disability", "has_bpl_card", "has_ration_card_nfsa_sfss", "has_eshram_card")
        return any(profile.flags.get(f) is True for f in pmmvy_flags) or (
            "asha_anganwadi_honorarium" in profile.carve_outs
        )

    def _apply_scheme_specific_rules(
        self,
        scheme: Scheme,
        profile: CitizenProfile,
        matched: List[str],
        hard_fails: List[str],
        verify: List[str],
        applied_exceptions: List[str],
        notes: List[str],
    ) -> None:
        sid = scheme.scheme_id

        # Madhu Babu Pension Yojana (MBPY Rules, 2026)
        if sid == "odisha_madhu_babu_pension":
            categories = set(profile.mbpy_categories)
            if profile.age is not None and profile.age >= 60:
                categories.add("old_age_60plus")
            if profile.flags.get("is_widow") is True:
                categories.add("widow")
            if profile.flags.get("has_udid_disability") is True:
                categories.add("pwd")
            if profile.gender == "transgender":
                categories.add("transgender")

            if not categories:
                verify.append(
                    "Must belong to one of 9 MBPY categories: Old Age (60+), Widow, PwD (40%+), "
                    "Unmarried Woman (>30), Divorcee/Deserted, Transgender (Sec-6 cert), Leprosy, HIV/AIDS, or COVID orphan."
                )
            else:
                matched.append(f"Matches MBPY vulnerable category: {', '.join(sorted(categories))}.")

                # Compute exact 2026 monthly pension slab
                if (profile.age is not None and profile.age >= 80) or (
                    profile.disability_percent is not None and profile.disability_percent >= 80
                ):
                    notes.append("Eligible for enhanced MBPY 2026 slab: ₹3,500/month (80+ yrs or 80%+ disability).")
                elif profile.disability_percent is not None and 60 <= profile.disability_percent < 80:
                    notes.append("Eligible for MBPY 2026 slab: ₹1,200/month (60%–79% disability).")
                else:
                    notes.append("Standard MBPY 2026 slab: ₹1,000/month (₹1,200 for 60–79% PwD; ₹3,500 for 80+ yrs / 80%+ PwD).")

                # Income ceiling waiver check (Rule 6)
                income_waived_cats = {"widow", "pwd", "divorcee_deserted", "hiv_aids"}
                if categories & income_waived_cats:
                    applied_exceptions.append(
                        "MBPY income waiver: The ₹60,000/year family income ceiling does NOT apply to "
                        "Widows, PwDs, Deserted/Divorcee women, or AIDS patients (tax/govt-employee exclusions still apply)."
                    )
                elif "unmarried_woman_30plus" in categories:
                    if profile.annual_income_inr is not None and profile.annual_income_inr > 60000:
                        hard_fails.append("Individual annual income exceeds ₹60,000/year for Unmarried Woman (>30) category.")
                    else:
                        notes.append("For Unmarried Women (>30), only INDIVIDUAL annual income (<= ₹60,000) is checked.")
                else:
                    if profile.annual_income_inr is None:
                        verify.append("Confirm Tahasildar-certified annual family income does not exceed ₹60,000.")
                    elif profile.annual_income_inr > 60000:
                        hard_fails.append(
                            f"Family annual income ₹{profile.annual_income_inr:,} exceeds MBPY ₹60,000/year ceiling."
                        )

        # Antyodaya Gruha Jojana (AGJ) pucca house & mechanized agri equipment checks
        elif sid == "odisha_antyodaya_gruha":
            if profile.flags.get("owns_pucca_house") is True:
                if "calamity_or_project_displaced" in profile.carve_outs:
                    applied_exceptions.append(
                        "AGJ Para 4.1.2 Override: Eligible despite pucca house / prior allotment due to "
                        "natural/man-made calamity damage, river/sea inundation, or Govt project relocation."
                    )
                else:
                    hard_fails.append(
                        "Household already owns/stays in a pucca house (only Para 4.1.2 calamity/relocation cases are exempted)."
                    )
            elif profile.flags.get("owns_pucca_house") is False:
                matched.append("Confirmed houseless or kutcha-house household.")
            else:
                verify.append("Confirm household is houseless/kutcha-house (or falls under Para 4.1.2 calamity/relocation).")

            if profile.has_mechanized_agri_equipment is True:
                hard_fails.append("AGJ excludes households owning mechanized 3-wheeler or 4-wheeler agricultural equipment.")

            if "fra_beneficiary" in profile.carve_outs:
                matched.append("Priority AGJ category: Forest Rights Act (FRA) 2006 beneficiary.")

        # PMMVY 2.0 second girl child note
        elif sid == "central_pmmvy":
            if "second_child_girl" in profile.carve_outs:
                notes.append("Qualifies for ₹6,000 single-instalment benefit for second girl child (pregnancy registration mandatory).")
            if profile.state and profile.state.strip().lower() == "odisha":
                notes.append(
                    "Odisha convergence (MAMATA-PMMVY): Combined benefits up to ₹10,000 (boy) or ₹12,000 (girl) via mamata-pmmvy.odisha.gov.in."
                )

    def _evaluate_exclusions(
        self,
        scheme: Scheme,
        profile: CitizenProfile,
        hard_fails: List[str],
        verify: List[str],
        applied_exceptions: List[str],
    ) -> None:
        excl = scheme.exclusions
        sid = scheme.scheme_id
        scope = "Applicant or any family member" if excl.applies_to_family else "Applicant"

        # Income tax payer
        if excl.exclude_income_tax_payer:
            if profile.is_income_tax_payer is True:
                hard_fails.append(f"{scope} is an income tax payer.")
            elif profile.is_income_tax_payer is None:
                verify.append(f"Confirm neither {scope.lower()} pays income tax.")

        # Government employee (with Subhadra & PM-KISAN carve-outs)
        if excl.exclude_govt_employee:
            if sid == "odisha_subhadra_yojana" and (
                "asha_anganwadi_honorarium" in profile.carve_outs
                or "outsourced_worker" in profile.carve_outs
            ):
                applied_exceptions.append(
                    "Subhadra Carve-Out: Honorarium workers (ASHA, Anganwadi, CRP, MBK) and "
                    "outsourced agency workers ARE eligible (regular Govt/PSU employees in the family remain excluded)."
                )
            elif sid == "central_pm_kisan" and (
                "mts_group_d_class_iv" in profile.carve_outs
                or "pension_under_10000" in profile.carve_outs
            ):
                applied_exceptions.append(
                    "PM-KISAN Carve-Out: Serving/retired MTS / Class IV / Group D staff and "
                    "pensioners receiving < ₹10,000/month ARE eligible."
                )
            elif profile.is_govt_employee is True:
                hard_fails.append(f"{scope} is a Government/PSU employee or pensioner.")
            elif profile.is_govt_employee is None:
                verify.append(f"Confirm {scope.lower()} is not a regular Govt/PSU employee.")

        # Political / Board representative (with Subhadra Ward Member carve-out)
        if excl.exclude_political_or_board_rep:
            if sid == "odisha_subhadra_yojana" and "ward_member_or_councillor" in profile.carve_outs:
                applied_exceptions.append(
                    "Subhadra Carve-Out: Ward Members and Councillors in ULBs/PRIs are NOT excluded."
                )
            elif profile.is_political_or_board_rep is True:
                hard_fails.append(f"{scope} holds an excluded political/constitutional/board position.")

        # Non-commercial 4-wheeler (with Subhadra tractor/light commercial vehicle carve-out)
        if excl.exclude_non_commercial_four_wheeler:
            if sid == "odisha_subhadra_yojana" and "commercial_vehicle_or_tractor" in profile.carve_outs:
                applied_exceptions.append(
                    "Subhadra Carve-Out: Tractors, mini-trucks, and light commercial goods vehicles are NOT excluded."
                )
            elif profile.owns_private_four_wheeler is True:
                hard_fails.append(f"{scope} owns a motorized/private 4-wheeler vehicle.")
        # Irrigated & non-irrigated land caps
        if excl.max_irrigated_land_acres is not None and profile.irrigated_land_acres is not None:
            if profile.irrigated_land_acres > excl.max_irrigated_land_acres:
                hard_fails.append(
                    f"Irrigated land ({profile.irrigated_land_acres} acres) exceeds cap "
                    f"({excl.max_irrigated_land_acres} acres)."
                )
        if excl.max_non_irrigated_land_acres is not None and profile.non_irrigated_land_acres is not None:
            if profile.non_irrigated_land_acres > excl.max_non_irrigated_land_acres:
                hard_fails.append(
                    f"Non-irrigated land ({profile.non_irrigated_land_acres} acres) exceeds cap "
                    f"({excl.max_non_irrigated_land_acres} acres)."
                )

        # Existing monthly govt financial aid cap (Subhadra: Rs 1,499/mo)
        if excl.max_existing_monthly_govt_aid_inr is not None and profile.existing_monthly_govt_aid_inr is not None:
            if profile.existing_monthly_govt_aid_inr > excl.max_existing_monthly_govt_aid_inr:
                hard_fails.append(
                    f"Existing govt aid ₹{profile.existing_monthly_govt_aid_inr:,}/month exceeds limit "
                    f"of ₹{excl.max_existing_monthly_govt_aid_inr:,}/month (₹1,500+/mo disqualifies)."
                )

        # Conflict schemes (e.g., PM Vishwakarma vs active PM SVANidhi)
        active_set = set(profile.active_scheme_ids)
        conflicts = active_set.intersection(excl.conflict_scheme_ids)
        if conflicts:
            conflict_str = ", ".join(sorted(conflicts))
            if sid == "central_pm_vishwakarma":
                if profile.prior_micro_loan_repaid is True:
                    applied_exceptions.append(
                        f"PM Vishwakarma Carve-Out: Prior loan under {conflict_str} is fully repaid, so applicant remains eligible."
                    )
                elif profile.prior_micro_loan_repaid is False:
                    hard_fails.append(
                        f"Active unrepaid loan under conflicting scheme ({conflict_str}) blocks PM Vishwakarma."
                    )
                else:
                    verify.append(
                        f"Confirm prior {conflict_str} loan is fully repaid (unrepaid loans within 5 years conflict with PM Vishwakarma)."
                    )
            else:
                hard_fails.append(f"Conflicts with active scheme(s): {conflict_str}.")

    def _evaluate_documents(self, scheme: Scheme, profile: CitizenProfile) -> List[DocumentStatus]:
        have = set(profile.available_docs)
        readiness: List[DocumentStatus] = []
        for req in scheme.required_documents:
            if req.doc_code in have:
                readiness.append(
                    DocumentStatus(
                        doc_code=req.doc_code,
                        mandatory=req.mandatory,
                        status="READY",
                        alternative_doc_codes=req.alternative_doc_codes,
                        satisfied_by=req.doc_code,
                    )
                )
            else:
                alt_match = next((alt for alt in req.alternative_doc_codes if alt in have), None)
                if alt_match:
                    readiness.append(
                        DocumentStatus(
                            doc_code=req.doc_code,
                            mandatory=req.mandatory,
                            status="SATISFIED_BY_ALTERNATIVE",
                            alternative_doc_codes=req.alternative_doc_codes,
                            satisfied_by=alt_match,
                        )
                    )
                else:
                    readiness.append(
                        DocumentStatus(
                            doc_code=req.doc_code,
                            mandatory=req.mandatory,
                            status="MISSING_MANDATORY" if req.mandatory else "OPTIONAL",
                            alternative_doc_codes=req.alternative_doc_codes,
                        )
                    )
        return readiness