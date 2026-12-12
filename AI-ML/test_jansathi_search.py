from __future__ import annotations

from datetime import date

from models import CitizenProfile, EligibilityStatus
from search_engine import JanSathiSearchEngine


def run_all_tests() -> None:
    engine = JanSathiSearchEngine(schemes_path="schemes.json", schema_path="scheme.schema.json")
    assert len(engine.schemes) == 10, f"Expected 10 schemes, loaded {len(engine.schemes)}"

    # 1. Subhadra Yojana: ASHA worker + tractor carve-out + exact DOB inside FY 2026-27 window
    res = engine.search(
        "I am an ASHA worker in Odisha with a tractor looking for women cash support",
        explicit_profile=CitizenProfile(
            state="Odisha",
            gender="female",
            dob=date(1995, 5, 10),
            annual_income_inr=180000,
            is_govt_employee=True,
            owns_private_four_wheeler=True,
            flags={"has_aadhaar_dbt_bank": True, "has_ration_card_nfsa_sfss": True},
        ),
    )
    top = res.results[0]
    assert top.scheme_id == "odisha_subhadra_yojana"
    assert top.eligibility.status == EligibilityStatus.CONDITIONAL_EXCEPTION
    assert any("ASHA" in ex for ex in top.eligibility.applied_exceptions)
    assert any("Tractors" in ex for ex in top.eligibility.applied_exceptions)

    # 2. Subhadra Yojana: Exact DOB cutoff boundary rejection (born 1966-04-01 turns 60 before qualifying window)
    res_dob = engine.search(
        "Subhadra Yojana for 59 year old woman in Odisha",
        explicit_profile=CitizenProfile(state="Odisha", gender="female", dob=date(1966, 4, 1)),
    )
    assert any(s.scheme_id == "odisha_subhadra_yojana" for s in res_dob.excluded_schemes)

    # 3. CM-KISAN (rural sharecropper / LAH with Job Card alternative for Land RoR)
    res_cm = engine.search(
        "rural landless agricultural labourer in Odisha needing money for goat rearing and poultry",
        explicit_profile=CitizenProfile(
            state="Odisha",
            rural_urban="rural",
            age=34,
            occupation="landless_agri_labourer",
            flags={"has_ration_card_nfsa_sfss": True, "has_aadhaar_dbt_bank": True},
            available_docs=["aadhaar_card", "ration_card", "dbt_bank_passbook", "job_card"],
        ),
    )
    assert res_cm.results[0].scheme_id == "odisha_cm_kisan"
    land_doc = next(d for d in res_cm.results[0].eligibility.document_readiness if d.doc_code == "land_ror")
    assert land_doc.status == "SATISFIED_BY_ALTERNATIVE" and land_doc.satisfied_by == "job_card"

    # 4. PM-KISAN: Group D / MTS carve-out
    res_pmk = engine.search(
        "I am a Group D MTS employee with agricultural land wanting 6000 rupees farmer income support",
        explicit_profile=CitizenProfile(
            is_govt_employee=True,
            flags={"owns_agricultural_land": True, "has_aadhaar_dbt_bank": True},
        ),
    )
    pmk = next(r for r in res_pmk.results if r.scheme_id == "central_pm_kisan")
    assert pmk.eligibility.status == EligibilityStatus.CONDITIONAL_EXCEPTION

    # 5. Krishi Vidya Nidhi Yojana (farmer child engineering student)
    res_kvn = engine.search(
        "Odisha engineering college fee scholarship for CM-KISAN farmer child",
        explicit_profile=CitizenProfile(state="Odisha", occupation="student", flags={"is_cm_kisan_child": True}),
    )
    assert res_kvn.results[0].scheme_id == "odisha_krishi_vidya_nidhi"

    # 6. PMJAY-GJAY: No ration card still surfaces Odisha Govt free hospital carve-out
    res_gjay = engine.search(
        "Need free hospital cancer treatment in Odisha without ration card BSKY GJAY",
        explicit_profile=CitizenProfile(state="Odisha", flags={"has_ration_card_nfsa_sfss": False}),
    )
    gjay = next(r for r in res_gjay.results if r.scheme_id == "odisha_pmjay_gjay")
    assert gjay.eligibility.status == EligibilityStatus.CONDITIONAL_EXCEPTION

    # 7. Antyodaya Gruha Jojana: Cyclone-damaged pucca house Para 4.1.2 override
    res_agj = engine.search(
        "My pucca house in rural Odisha was destroyed by cyclone, need housing grant",
        explicit_profile=CitizenProfile(
            state="Odisha",
            rural_urban="rural",
            annual_income_inr=120000,
            flags={"owns_pucca_house": True, "has_aadhaar_dbt_bank": True},
        ),
    )
    assert res_agj.results[0].scheme_id == "odisha_antyodaya_gruha"
    assert res_agj.results[0].eligibility.status == EligibilityStatus.CONDITIONAL_EXCEPTION

    # 8. Madhu Babu Pension Yojana: 82-year-old widow gets income waiver + Rs 3,500 slab note
    res_mbpy = engine.search(
        "82 years old widow in Odisha needing monthly pension bidhaba bhatta",
        explicit_profile=CitizenProfile(state="Odisha", age=82, annual_income_inr=90000, flags={"is_widow": True}),
    )
    assert res_mbpy.results[0].scheme_id == "odisha_madhu_babu_pension"
    assert any("₹3,500" in n for n in res_mbpy.results[0].eligibility.special_notes)
    assert any("income waiver" in ex.lower() for ex in res_mbpy.results[0].eligibility.applied_exceptions)

    # 9. PMMVY 2.0: Pregnant woman with < Rs 8L income + second girl child
    res_pmmvy = engine.search(
        "Pregnant woman in Odisha expecting second girl child, family income 3 lakh",
        explicit_profile=CitizenProfile(
            state="Odisha",
            age=26,
            gender="female",
            annual_income_inr=300000,
            flags={"is_pregnant_or_lactating": True, "has_aadhaar_dbt_bank": True},
        ),
    )
    assert res_pmmvy.results[0].scheme_id == "central_pmmvy"
    assert any("₹6,000" in n for n in res_pmmvy.results[0].eligibility.special_notes)

    # 10. PM Vishwakarma vs PM SVANidhi: active loan conflicts, repaid loan unlocks carve-out
    res_vis_conflict = engine.search(
        "Carpenter needing 15000 toolkit grant and 5 percent loan",
        explicit_profile=CitizenProfile(
            age=30,
            occupation="traditional_artisan",
            active_scheme_ids=["central_pm_svanidhi"],
            prior_micro_loan_repaid=False,
        ),
    )
    assert any(s.scheme_id == "central_pm_vishwakarma" for s in res_vis_conflict.excluded_schemes)

    res_vis_ok = engine.search(
        "Carpenter needing 15000 toolkit grant and 5 percent loan",
        explicit_profile=CitizenProfile(
            age=30,
            occupation="traditional_artisan",
            active_scheme_ids=["central_pm_svanidhi"],
            prior_micro_loan_repaid=True,
            flags={"has_aadhaar_dbt_bank": True},
        ),
    )
    assert res_vis_ok.results[0].scheme_id == "central_pm_vishwakarma"
    assert res_vis_ok.results[0].eligibility.status == EligibilityStatus.CONDITIONAL_EXCEPTION

    # 11. PM SVANidhi: Street vendor / thelewala working capital loan
    res_sva = engine.search("vegetable thelewala footpath street vendor loan 15000 RuPay credit card")
    assert res_sva.results[0].scheme_id == "central_pm_svanidhi"

    # 12. Odia script query test
    res_odia = engine.search("ସୁଭଦ୍ରା ଯୋଜନା ଓଡ଼ିଶା ମହିଳା ସହାୟତା")
    assert res_odia.inferred_profile.preferred_language == "or"
    assert res_odia.results[0].scheme_id == "odisha_subhadra_yojana"

    print("All 12 Track 1 JanSathi search & eligibility tests passed across all 10 schemes!")


if __name__ == "__main__":
    run_all_tests()