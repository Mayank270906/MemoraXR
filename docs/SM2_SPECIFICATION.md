# SuperMemo 2 (SM-2) Spaced Repetition Specification

**Project**: MemoraXR  
**Author**: Member 2 (Backend & Algorithm Lead)  
**Version**: 1.0 (Week 2 Implementation)

---

## 1. Overview & Theoretical Foundation

The **SuperMemo-2 (SM-2)** algorithm is a proven spaced repetition model developed by Dr. Piotr Woźniak. In MemoraXR, SM-2 is paired with the **Method of Loci (Memory Palace)** to compute the optimal recall threshold when educational concepts risk being forgotten according to the Ebbinghaus Forgetting Curve.

---

## 2. Core Parameters

| Variable | Symbol | Type | Description | Initial Value |
| :--- | :--- | :--- | :--- | :--- |
| **Quality** | $q$ | Integer $[0, 5]$ | User's self-assessed recall confidence or quiz result | — |
| **Repetitions** | $n$ | Integer $\ge 0$ | Number of consecutive successful recall cycles | $0$ |
| **Ease Factor** | $EF$ | Float $\ge 1.3$ | Multiplier reflecting relative concept difficulty | $2.5$ |
| **Interval** | $I$ | Integer $\ge 0$ | Inter-repetition interval in days | $0$ |
| **Next Review** | $Date_{next}$ | Timestamp | Calendar date when the concept is next scheduled for recall | Today |

---

## 3. Quality Rating Scale ($q$)

| Grade ($q$) | Recall Quality | Meaning |
| :--- | :--- | :--- |
| **5** | Perfect Recall | Instant response with complete confidence |
| **4** | Correct Recall | Correct answer after slight hesitation |
| **3** | Hard Recall | Correct answer recalled with significant effort |
| **2** | Incorrect (Near Miss) | Wrong answer, but upon viewing answer it felt familiar |
| **1** | Incorrect (Vague) | Wrong answer, only vague familiarity |
| **0** | Complete Blackout | Total memory lapse, concept forgotten entirely |

---

## 4. Mathematical Formulation

### 4.1 Interval Calculation ($I$)
For a given repetition count $n$ after rating $q$:

$$
I(n) = 
\begin{cases}
1 & \text{if } q \ge 3 \text{ and } n = 1 \\
6 & \text{if } q \ge 3 \text{ and } n = 2 \\
\operatorname{round}(I(n-1) \times EF) & \text{if } q \ge 3 \text{ and } n > 2 \\
1 & \text{if } q < 3 \quad (\text{Reset to beginning})
\end{cases}
$$

### 4.2 Repetitions Progression ($n$)
$$
n' = 
\begin{cases}
n + 1 & \text{if } q \ge 3 \\
0 & \text{if } q < 3
\end{cases}
$$

### 4.3 Ease Factor Adjustment ($EF$)
The Ease Factor is dynamically recalculated after every response according to the polynomial:

$$
EF' = EF + \left(0.1 - (5 - q) \times (0.08 + (5 - q) \times 0.02)\right)
$$

**Lower Bound**:
$$
EF' \ge 1.3
$$

*(If $EF' < 1.3$, it is clamped to $1.3$. High values have no upper bound, though typical mastery hovers around $2.5 - 3.2$.)*

---

## 5. Overdue and Missed Review Behavior

- **Overdue Concept ($Today > Date_{next}$)**: If a user reviews an overdue concept successfully ($q \ge 3$), the algorithm rewards them by applying the new interval calculated from the intended interval, preventing artificial deflation.
- **Failed Review ($q < 3$)**: Repetitions are reset to $n = 0$, the interval resets to $I = 1$ day, and $EF$ is reduced (e.g. for $q=0$, $EF$ drops by $0.8$). The concept is queued for review the next day.

---

## 6. Algorithm Pseudocode

```python
def calculate_sm2(quality: int, repetitions: int = 0, ease_factor: float = 2.5, interval: int = 0):
    # Clamp quality to valid range [0, 5]
    q = max(0, min(5, quality))
    ef = max(1.3, ease_factor)
    reps = repetitions
    next_interval = interval

    if q >= 3:
        if reps == 0:
            next_interval = 1
        elif reps == 1:
            next_interval = 6
        else:
            next_interval = round(interval * ef)
        reps += 1
    else:
        reps = 0
        next_interval = 1

    # Update Ease Factor
    ef = ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
    if ef < 1.3:
        ef = 1.3

    next_review_date = current_date() + days(next_interval)

    return {
        "repetitions": reps,
        "easeFactor": round(ef, 3),
        "interval": next_interval,
        "nextReviewDate": next_review_date,
        "isMastered": (reps >= 4 and ef >= 2.0)
    }
```

---

## 7. Sample Calculation Traces

### Example 1: Consistent High Recall ($q=5, 5, 5, 5$)
- **Cycle 1**: $q=5 \implies n=1, EF=2.60, I=1 \text{ day}$
- **Cycle 2**: $q=5 \implies n=2, EF=2.70, I=6 \text{ days}$
- **Cycle 3**: $q=5 \implies n=3, EF=2.80, I=6 \times 2.70 = 16 \text{ days}$
- **Cycle 4**: $q=5 \implies n=4, EF=2.90, I=16 \times 2.80 = 45 \text{ days}$ *(Mastered)*

### Example 2: Hard Concept with Struggle ($q=3, 2, 4$)
- **Cycle 1**: $q=3 \implies n=1, EF=2.36, I=1 \text{ day}$
- **Cycle 2**: $q=2 \implies n=0, EF=2.04, I=1 \text{ day}$ *(Lapse reset)*
- **Cycle 3**: $q=4 \implies n=1, EF=2.04, I=1 \text{ day}$
