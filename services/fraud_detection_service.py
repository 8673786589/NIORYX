
def calculate_risk_score(
    transaction,
    recent_transaction_count=0,
    average_amount=None,
    is_new_merchant=False,
    location_mismatch=False
):
    score = 0
    reasons = []

    # Rule 1: Large transaction amount
    if transaction.amount >= 100000:
        score += 25
        reasons.append("Very high transaction amount")

    elif transaction.amount >= 50000:
        score += 15
        reasons.append("High transaction amount")

    # Rule 2: Transaction frequency
    if recent_transaction_count >= 5:
        score += 30
        reasons.append("High transaction frequency")

    # Rule 3: Unusual spending
    if average_amount is not None and average_amount > 0:
        if transaction.amount >= average_amount * 3:
            score += 25
            reasons.append(
                "Amount is much higher than historical average"
            )

    # Rule 4: First-time merchant
    if is_new_merchant:
        score += 10
        reasons.append(
            "First transaction with this merchant"
        )

    # Rule 5: Location mismatch
    if location_mismatch:
        score += 20
        reasons.append("Unusual transaction location")

    score = min(score, 100)

    if score >= 75:
        risk_level = "CRITICAL"
    elif score >= 50:
        risk_level = "HIGH"
    elif score >= 25:
        risk_level = "MEDIUM"
    else:
        risk_level = "LOW"

    return {
        "risk_score": score,
        "risk_level": risk_level,
        "reasons": reasons
    }
