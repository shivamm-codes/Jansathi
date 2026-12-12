from __future__ import annotations

import os
import re
from datetime import date
from typing import Optional

from models import CitizenProfile

_INDIC_DIGITS = str.maketrans("୦୧୨୩୪୫୬୭୮୯०१२३४५६७८९", "01234567890123456789")


def _normalize_digits(text: str) -> str:
    return text.translate(_INDIC_DIGITS)


def parse_query_offline(query: str) -> CitizenProfile:
    """
    Fast, deterministic, zero-network multilingual (English/Hindi/Odia/Hinglish)
    profile extractor from natural citizen queries.
    """
    q = _normalize_digits(query.strip())
    ql = q.lower()

    profile = CitizenProfile()

    # Detect preferred output language by script
    if re.search(r"[\u0B00-\u0B7F]", q):
        profile.preferred_language = "or"
    elif re.search(r"[\u0900-\u097F]", q):
        profile.preferred_language = "hi"
    else:
        profile.preferred_language = "en"

    # State detection
    if any(k in ql for k in (
        "odisha", "orissa", "ଓଡ଼ିଶା", "ଓଡିଶା", "ओडिशा",
        "bhubaneswar", "cuttack", "puri", "koraput", "kalahandi", "sambalpur",
    )):
        profile.state = "Odisha"
    else:
        for other_state in ("bihar", "jharkhand", "west bengal", "uttar pradesh", "maharashtra", "delhi", "tamil nadu", "karnataka", "gujarat"):
            if other_state in ql:
                profile.state = other_state.title()
                break

    # Rural / Urban detection
    if any(k in ql for k in ("rural", "village", "gramin", "panchayat", "gaon", "गांव", "गाँव", "ग्रामीण", "ଗ୍ରାମ", "ଗାଁ")):
        profile.rural_urban = "rural"
    elif any(k in ql for k in ("urban", "city", "town", "municipal", "ulb", "shahar", "शहर", "शहरी", "ସହର")):
        profile.rural_urban = "urban"

    # Exact DOB detection (YYYY-MM-DD or DD/MM/YYYY)
    iso_dob = re.search(r"\b(19\d{2}|20\d{2})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])\b", q)
    dmy_dob = re.search(r"\b(0?[1-9]|[12]\d|3[01])[./-](0?[1-9]|1[0-2])[./-](19\d{2}|20\d{2})\b", q)
    if iso_dob:
        y, m, d = map(int, iso_dob.groups())
        profile.dob = date(y, m, d)
    elif dmy_dob:
        d, m, y = map(int, dmy_dob.groups())
        profile.dob = date(y, m, d)

    # Age detection (English, Hindi, Odia)
    age_match = re.search(
        r"(?:age\s*(?:is|of)?\s*|aged\s*|ବୟସ\s*|उम्र\s*)(\d{1,2})\b"
        r"|\b(\d{1,2})\s*(?:years?\s*old|yrs?\s*old|yr\s*old|yo|sal|saal|ବର୍ଷ|साल)",
        ql,
    )
    if age_match:
        age_val = int(age_match.group(1) or age_match.group(2))
        if 0 <= age_val <= 110:
            profile.age = age_val

    # Annual income detection (English, Hindi लाख, Odia ଲକ୍ଷ)
    lakh_match = re.search(r"(\d+(?:\.\d+)?)\s*(?:lakh|lac|लाख|ଲକ୍ଷ)s?", ql)
    monthly_inc = re.search(r"(?:rs\.?|₹)?\s*(\d[\d,]*)\s*(?:/|\s*per\s*)\s*(?:month|mo)\b", ql)
    annual_inc = re.search(r"(?:income|earn(?:ing)?|salary|आय|ଆୟ)\s*(?:of|is)?\s*(?:rs\.?|₹)?\s*(\d[\d,]{3,})", ql)
    if lakh_match:
        profile.annual_income_inr = int(float(lakh_match.group(1)) * 100_000)
    elif monthly_inc and "pension" not in ql and "aid" not in ql:
        profile.annual_income_inr = int(monthly_inc.group(1).replace(",", "")) * 12
    elif annual_inc:
        profile.annual_income_inr = int(annual_inc.group(1).replace(",", ""))

    # Gender detection (avoid tagging a student as male just because "my father" appears)
    if any(k in ql for k in ("transgender", "third gender", "kinnar", "ट्रांसजेंडर", "କିନ୍ନର", "ତୃତୀୟ ଲିଙ୍ଗ")):
        profile.gender = "transgender"
    elif any(k in ql for k in (
        "woman", "women", "female", "housewife", "homemaker", "widow", "bidhaba",
        "mahila", "pregnant", "mother", "lactating", "garbhavati", "girl",
        "ମହିଳା", "ବିଧବା", "ଗର୍ଭବତୀ", "ପ୍ରସୂତି", "महिला", "विधवा", "गर्भवती", "गृहिणी",
    )):
        profile.gender = "female"
    elif re.search(r"\b(male|man)\b", ql) or any(k in ql for k in ("पुरुष", "ପୁରୁଷ")):
        profile.gender = "male"

    # Occupation detection (student FIRST so parent's farmer occupation doesn't override)
    if any(k in ql for k in (
        "student", "college", "engineering", "medical", "diploma", "iti", "nursing",
        "phd", "scholarship", "college fee",
        "छात्र", "छात्रा", "कॉलेज", "इंजीनियरिंग", "मेडिकल", "छात्रवृत्ति", "स्कॉलरशिप", "फीस",
        "ଛାତ୍ର", "ଛାତ୍ରୀ", "କଲେଜ", "ଇଞ୍ଜିନିୟରିଂ", "ମେଡିକାଲ", "ବୃତ୍ତି", "ସ୍କଲାରଶିପ", "ଫିସ୍",
    )):
        profile.occupation = "student"
    elif any(k in ql for k in (
        "landless", "agri labourer", "agricultural labourer", "farm labourer", "sharecropper",
        "भूमिहीन", "खेतिहर मजदूर", "बटाईदार", "ଭୂମିହୀନ", "କୃଷି ଶ୍ରମିକ", "ଭାଗଚାଷୀ",
    )):
        profile.occupation = "landless_agri_labourer"
    elif any(k in ql for k in (
        "farmer", "kisan", "chasi", "kheti", "farming", "cultivator", "crop",
        "କିଷାନ", "ଚାଷୀ", "ଚାଷ", "किसान", "खेती",
    )):
        profile.occupation = "small_marginal_farmer"
    elif any(k in ql for k in (
        "street vendor", "hawker", "thelewala", "rehriwala", "footpath", "vegetable vendor",
        "tea stall", "pakoda", "pan shop",
        "ठेला", "ठेले", "रेहड़ी", "फेरीवाला", "फुटपाथ", "सब्जी बेच",
        "ଠେଲା", "ଉଠାଦୋକାନୀ", "ରାସ୍ତାକଡ଼", "ପରିବା ବିକାଳି",
    )):
        profile.occupation = "street_vendor"
    elif any(k in ql for k in (
        "carpenter", "blacksmith", "potter", "tailor", "barber", "cobbler", "mason",
        "goldsmith", "sculptor", "dhobi", "darzi", "lohar", "suthar", "kumhaar",
        "rajmistri", "artisan", "craftsperson", "boat maker", "weaver",
        "बढ़ई", "लोहार", "कुम्हार", "दर्जी", "नाई", "मोची", "राजमिस्त्री", "कारीगर", "शिल्पकार",
        "ବଢ଼େଇ", "କମାର", "କୁମ୍ଭାର", "ଦରଜୀ", "ବାରିକ", "ମୋଚି", "ରାଜମିସ୍ତ୍ରୀ", "ଶିଳ୍ପୀ", "କାରିଗର",
    )):
        profile.occupation = "traditional_artisan"
    elif any(k in ql for k in ("housewife", "homemaker", "गृहिणी", "ଗୃହିଣୀ")):
        profile.occupation = "homemaker"

    # Profile flags
    if any(k in ql for k in ("widow", "bidhaba", "ବିଧବା", "विधवा")):
        profile.flags["is_widow"] = True
        profile.mbpy_categories.append("widow")
    if any(k in ql for k in (
        "pregnant", "lactating", "delivery", "maternity", "newborn", "garbhavati",
        "गर्भवती", "प्रसूति", "स्तनपान", "ଗର୍ଭବତୀ", "ପ୍ରସୂତି",
    )):
        profile.flags["is_pregnant_or_lactating"] = True
    if any(k in ql for k in ("disabled", "disability", "pwd", "handicap", "divyang", "udid", "दिव्यांग", "विकलांग", "ଦିବ୍ୟାଙ୍ଗ", "ଭିନ୍ନକ୍ଷମ")):
        profile.flags["has_udid_disability"] = True
        profile.mbpy_categories.append("pwd")
        pct = re.search(r"(\d{2,3})\s*%\s*(?:disab|pwd|handicap)?", ql)
        if pct:
            profile.disability_percent = int(pct.group(1))
    if any(k in ql for k in ("cm-kisan child", "cm kisan child", "farmer's son", "farmer's daughter", "farmer child", "farmer children")) or (
        any(p in ql for p in ("my father", "my mother", "my parents", "father is", "mother is", "मेरे पिता", "मेरे पापा", "मेरी माँ", "ମୋ ବାପା", "ମୋ ପିତା", "ମୋ ମା"))
        and any(f in ql for f in ("farmer", "kisan", "chasi", "किसान", "କିଷାନ", "ଚାଷୀ"))
    ):
        profile.flags["is_cm_kisan_child"] = True
    if any(k in ql for k in (
        "kutcha", "houseless", "no house", "mud house", "leaking roof", "thatched",
        "कच्चा घर", "बेघर", "घर नहीं", "छत टपक",
        "କଚ୍ଚା ଘର", "ଛପର ଘର", "ଘର ନାହିଁ", "ଘର ଭାଙ୍ଗି",
    )):
        profile.flags["owns_pucca_house"] = False
    elif "pucca house" in ql and "need pucca house" not in ql and "want pucca house" not in ql:
        profile.flags["owns_pucca_house"] = True
    if any(k in ql for k in ("no ration card", "without ration card", "don't have ration card", "राशन कार्ड नहीं", "ରେସନ କାର୍ଡ ନାହିଁ", "ରାସନ କାର୍ଡ ନାହିଁ")):
        profile.flags["has_ration_card_nfsa_sfss"] = False
    elif any(k in ql for k in ("ration card", "nfsa", "sfss", "राशन कार्ड", "ରେସନ କାର୍ଡ", "ରାସନ କାର୍ଡ")):
        profile.flags["has_ration_card_nfsa_sfss"] = True
    if any(k in ql for k in ("own land", "landholding", "my land", "agricultural land", "farm land", "acres", "खेती की जमीन", "ଚାଷ ଜମି")):
        if not any(nl in ql for nl in ("landless", "भूमिहीन", "ଭୂମିହୀନ")):
            profile.flags["owns_agricultural_land"] = True
    if "sc/st" in ql or re.search(r"\b(sc|st|scheduled caste|scheduled tribe)\b", ql):
        profile.flags["is_sc_st"] = True

    # Carve-out signals
    if any(k in ql for k in ("asha", "anganwadi", "aww", "awh", "crp", "mbk", "honorarium", "आशा", "आंगनवाड़ी", "ଆଶା", "ଅଙ୍ଗନବାଡ଼ି")):
        profile.carve_outs.append("asha_anganwadi_honorarium")
    if "outsourc" in ql:
        profile.carve_outs.append("outsourced_worker")
    if any(k in ql for k in ("ward member", "councillor", "वार्ड मेंबर", "ୱାର୍ଡ ମେମ୍ବର")):
        profile.carve_outs.append("ward_member_or_councillor")
    if any(k in ql for k in ("tractor", "mini-truck", "mini truck", "commercial vehicle", "goods vehicle", "ट्रैक्टर", "ଟ୍ରାକ୍ଟର")):
        profile.carve_outs.append("commercial_vehicle_or_tractor")
    if any(k in ql for k in ("group d", "class iv", "class 4", "mts", "multi tasking staff")):
        profile.carve_outs.append("mts_group_d_class_iv")
    if any(k in ql for k in (
        "cyclone", "flood", "fire", "earthquake", "elephant", "displaced", "relocated", "inundation",
        "तूफान", "चक्रवात", "बाढ़", "आग", "भूकंप", "ବାତ୍ୟା", "ବନ୍ୟା", "ଅଗ୍ନିକାଣ୍ଡ", "ଭୂମିକମ୍ପ",
    )):
        profile.carve_outs.append("calamity_or_project_displaced")
    if "fra" in ql or "forest rights" in ql:
        profile.carve_outs.append("fra_beneficiary")
    if any(k in ql for k in ("second girl", "2nd girl", "second child is a girl", "दूसरी बेटी", "दूसरी बच्ची", "ଦ୍ୱିତୀୟ ଶିଶୁ କନ୍ୟା", "ଦ୍ୱିତୀୟ ଝିଅ")):
        profile.carve_outs.append("second_child_girl")
    if any(k in ql for k in ("unmarried woman", "unmarried female", "अविवाहित महिला", "ଅବିବାହିତା ମହିଳା")):
        profile.mbpy_categories.append("unmarried_woman_30plus")
    if any(k in ql for k in ("divorcee", "divorced", "deserted", "तलाकशुदा", "ଛାଡ଼ପତ୍ର", "ପରିତ୍ୟକ୍ତା")):
        profile.mbpy_categories.append("divorcee_deserted")
    if "leprosy" in ql or "कुष्ठ" in ql or "କୁଷ୍ଠ" in ql:
        profile.mbpy_categories.append("leprosy_cured")
    if "hiv" in ql or "aids" in ql or "एड्स" in ql or "ଏଡ୍ସ" in ql:
        profile.mbpy_categories.append("hiv_aids")
    if "covid orphan" in ql:
        profile.mbpy_categories.append("covid_orphan")

    # Exclusions hinted in query
    if "income tax" in ql and "not" not in ql and "no income tax" not in ql:
        profile.is_income_tax_payer = True
    if any(k in ql for k in ("govt employee", "government employee", "government job", "psu employee", "सरकारी नौकरी", "ସରକାରୀ ଚାକିରି")):
        profile.is_govt_employee = True

    return profile

def parse_query_with_gemini(query: str, model_name: Optional[str] = None) -> Optional[CitizenProfile]:
    """Optional structured profile extraction routed through Prune's Gemini client."""
    import json
    from prune_client import PARSER_MODEL, generate_text_via_prune

    schema_json = json.dumps(CitizenProfile.model_json_schema())
    prompt = (
        "Extract ONLY explicitly stated or strongly implied citizen facts from the query "
        "into valid JSON matching this schema. Leave unmentioned fields null/empty. "
        "Never guess or fabricate facts. Return ONLY raw JSON with no markdown fences.\n\n"
        f"Schema: {schema_json}\n\n"
        f"Citizen query: {query}"
    )

    try:
        content = generate_text_via_prune(
            prompt,
            model_name=model_name or PARSER_MODEL,
            workload="structured_extraction",
        )
    except Exception:
        return None

def merge_profiles(inferred: CitizenProfile, explicit: Optional[CitizenProfile]) -> CitizenProfile:
    """Explicit UI/form filters always override text-inferred profile fields."""
    if explicit is None:
        return inferred

    merged = inferred.model_copy(deep=True)
    for field_name in CitizenProfile.model_fields:
        exp_val = getattr(explicit, field_name)
        if field_name == "flags":
            for k, v in exp_val.items():
                if v is not None:
                    merged.flags[k] = v
        elif isinstance(exp_val, list):
            if exp_val:
                merged_list = list(dict.fromkeys(getattr(merged, field_name) + exp_val))
                setattr(merged, field_name, merged_list)
        elif exp_val is not None:
            setattr(merged, field_name, exp_val)
    return merged