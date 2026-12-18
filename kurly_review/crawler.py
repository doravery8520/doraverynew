"""컬리 상품 후기 수집기.

상품 페이지가 내부적으로 부르는 공개 후기 API를 그대로 사용합니다.
로그인 없이 동작하며, 한 번에 최대 50건씩 커서(after) 방식으로 다음 페이지를 가져옵니다.
"""
import re
import time
from typing import Callable

import pandas as pd
import requests

API = "https://api.kurly.com/product-review/v4/contents-products/{no}/reviews"
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                  "(KHTML, like Gecko) Chrome/131.0 Safari/537.36",
    "Accept": "application/json",
    "Referer": "https://www.kurly.com/",
}
PAGE_SIZE = 50


def parse_product_no(url_or_no: str) -> str:
    """'https://www.kurly.com/goods/5062316?...' 또는 '5062316' 에서 상품번호를 꺼냅니다."""
    s = url_or_no.strip()
    m = re.search(r"/goods/(\d+)", s)
    if m:
        return m.group(1)
    if s.isdigit():
        return s
    raise ValueError("상품 주소(…/goods/숫자) 또는 상품번호를 입력해 주세요.")


def fetch_reviews(
    product_no: str,
    limit: int = 300,
    sort: str = "RECENTLY",
    progress: Callable[[int, int], None] | None = None,
    should_stop: Callable[[], bool] | None = None,
    delay: float = 0.4,
) -> pd.DataFrame:
    """후기를 limit 건까지 모아 DataFrame으로 돌려줍니다. sort: RECENTLY | RECOMMEND"""
    rows, after = [], None
    with requests.Session() as s:
        s.headers.update(HEADERS)
        while len(rows) < limit:
            if should_stop and should_stop():
                break
            params = {"sortType": sort, "size": min(PAGE_SIZE, limit - len(rows)),
                      "onlyImage": "false"}
            if after:
                params["after"] = after
            r = s.get(API.format(no=product_no), params=params, timeout=15)
            r.raise_for_status()
            body = r.json()
            if not body.get("success"):
                raise RuntimeError(body.get("message") or "후기 API 응답 오류")
            data = body["data"]
            reviews = data.get("reviews") or []
            for rv in reviews:
                rows.append({
                    "no": rv.get("no"),
                    "작성일": rv.get("registeredAt"),
                    "작성자": rv.get("ownerName"),
                    "등급": rv.get("ownerGrade"),
                    "도움돼요": rv.get("likeCount", 0),
                    "상품": rv.get("dealProductName"),
                    "내용": (rv.get("contents") or "").strip(),
                })
            if progress:
                progress(min(len(rows), limit), limit)
            after = (data.get("nextCursor") or {}).get("after")
            if not reviews or not after:
                break  # 더 가져올 후기가 없음
            time.sleep(delay)  # 서버에 부담을 주지 않도록 잠깐 쉬기

    df = pd.DataFrame(rows[:limit])
    if not df.empty:
        df = df.drop_duplicates(subset="no")
        df["작성일"] = pd.to_datetime(df["작성일"], errors="coerce")
    return df
