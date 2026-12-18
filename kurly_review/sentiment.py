"""한국어 상품 후기용 간단한 감성(긍정/부정) 분석기.

컬리 후기에는 별점이 없어서, 후기 문장 속 단어로 점수를 매깁니다.
- 부정 표현(예: '신선하지 않', '단맛이 없')을 먼저 찾아 지우고 점수를 깎습니다.
- 남은 문장에서 긍정 표현을 찾아 점수를 더합니다.
- '상한 것 없이'처럼 부정 단어를 다시 부정하면 긍정으로 칩니다.
- '~지만', '그런데'로 나뉜 문장은 마지막 절이 결론인 경우가 많아 1.5배 가중치를 줍니다.
점수 > 0 이면 긍정, < 0 이면 부정, 0 이면 중립입니다.
"""
import re

# 부정 표현 (정규식). 부정형(…지 않다/없다)을 먼저 둬야 긍정 단어로 잘못 잡히지 않습니다.
NEGATIVE_PATTERNS = [
    r"(맛있|달|신선하|싱싱하|탱탱하|좋|괜찮|새콤달콤하|상큼하)지\s?않",
    r"(맛있|달|신선하|싱싱하|탱탱하|좋)지\s?(는\s?)?않",
    r"(단맛|당도|맛|과즙|향)[이가은는도]?\s?.{0,4}(없|부족|떨어)",
    r"안\s?(좋|달|맛있|신선)",
    r"맛\s?없", r"실망", r"별로", r"아쉽", r"아쉬[워웠]", r"최악", r"불만",
    r"싱거", r"싱겁", r"밍밍", r"시[어었]", r"셔[요서]", r"시큼", r"너무\s?셔",
    r"상했", r"상한", r"상해", r"썩", r"곰팡", r"물러", r"무른", r"물렀", r"무르",
    r"터진", r"터져", r"짓무", r"퍽퍽", r"푸석", r"바람\s?(이\s?)?빠", r"쭈글",
    r"말라", r"마른", r"비싸", r"비쌉", r"반품", r"환불", r"교환",
    r"다시는", r"안\s?살", r"안\s?사[요겠]", r"못\s?먹", r"버렸", r"버림", r"버려",
    r"과숙", r"작[아고네]", r"맹[숭슝]", r"짜증", r"물컹", r"마르[고게]", r"자잘", r"쓴맛", r"딱딱",
    r"ㅠ", r"ㅜ",
]

POSITIVE_PATTERNS = [
    r"새콤달콤", r"맛있", r"맛나", r"꿀맛", r"달[고아았서콤다네]", r"달달", r"상큼",
    r"좋[아았고네습은다음]", r"만족", r"최고", r"신선", r"싱싱", r"탱탱", r"과즙",
    r"추천", r"강추", r"재구매", r"재주문", r"또\s?(샀|사|주문|구매)", r"계속\s?(사|구매|주문)",
    r"굿", r"훌륭", r"감사", r"괜찮", r"짱", r"예쁘", r"깨끗", r"넉넉", r"알차",
    r"부드럽", r"향긋", r"먹을\s?만", r"새콤", r"촉촉", r"먹기\s?좋", r"잘\s?먹", r"뚝딱", r"합리적", r"저렴",
    r"ㅎㅎ", r"\^\^",
]

# '상한 것 없이', '무른 귤 하나도 없' 처럼 부정 단어를 다시 부정하면 긍정으로 칩니다.
NEGATED_NEGATIVE_PATTERNS = [
    r"(상한|상하|물러|무른|물렀|무르|터진|곰팡|썩은|썩|짓무른|시든|깨진)\s?"
    r"(것|거|게|귤|건|애|과일|부분)?\s?(이|은|는|도|가)?\s?(하나도|1도|전혀|단\s?한\s?개도)?\s?(없|안\s?보)",
    r"(실망|후회)\s?(하지\s?않|안\s?|없)",
    r"(당도|단맛)[이가은는도]?\s?(아주|정말|꽤|매우|너무)?\s?(높|좋|최고)",
]

CONTRAST = re.compile(r"(지만|는데요?|그런데|근데|하지만|그러나)")

_negneg = [re.compile(p) for p in NEGATED_NEGATIVE_PATTERNS]
_neg = [re.compile(p) for p in NEGATIVE_PATTERNS]
_pos = [re.compile(p) for p in POSITIVE_PATTERNS]


def _clause_score(text: str) -> tuple[float, list[str], list[str]]:
    neg_hits, pos_hits = [], []
    for pat in _negneg:
        for m in pat.finditer(text):
            pos_hits.append(m.group(0))
        text = pat.sub(" ", text)
    for pat in _neg:
        for m in pat.finditer(text):
            neg_hits.append(m.group(0))
        text = pat.sub(" ", text)  # 부정 표현은 지워서 긍정으로 다시 잡히지 않게
    for pat in _pos:  # 긴 표현부터 찾고 지워서 '새콤달콤'이 '새콤'·'달콤'으로 또 세지지 않게
        for m in pat.finditer(text):
            pos_hits.append(m.group(0))
        text = pat.sub(" ", text)
    return len(pos_hits) - len(neg_hits), pos_hits, neg_hits


def analyze(text: str) -> dict:
    """후기 한 건을 분석해 점수, 판정, 찾은 단어를 돌려줍니다."""
    text = (text or "").strip()
    parts = CONTRAST.split(text)
    # split 결과에서 접속 표현 자체는 빼고, 마지막 절(결론)에만 가중치 1.5
    texts = [p for p in parts if not CONTRAST.fullmatch(p)]
    clauses = [(p, 1.0) for p in texts]
    if len(clauses) > 1:
        clauses[-1] = (clauses[-1][0], 1.5)

    score, pos_all, neg_all = 0.0, [], []
    for clause, w in clauses:
        s, p, n = _clause_score(clause)
        score += s * w
        pos_all += p
        neg_all += n

    if score > 0:
        label = "긍정"
    elif score < 0:
        label = "부정"
    else:
        label = "중립"
    return {
        "score": round(score, 2),
        "sentiment": label,
        "pos_words": ", ".join(pos_all),
        "neg_words": ", ".join(neg_all),
    }
