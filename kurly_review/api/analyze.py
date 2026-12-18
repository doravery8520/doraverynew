"""Vercel 서버리스 함수: 컬리 후기 수집 + Pandas 감성 분석

GET /api/analyze?url=<상품주소>&limit=300&sort=RECENTLY
  → 분석 결과 JSON
GET /api/analyze?...&format=xlsx
  → 데스크톱 앱과 같은 꾸민 엑셀 파일
"""
import io
import json
import os
import sys
from http.server import BaseHTTPRequestHandler
from urllib.parse import parse_qs, quote, urlparse

# 데스크톱 앱과 같은 수집·분석 코드를 그대로 씁니다 (상위 폴더)
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pandas as pd  # noqa: E402

from crawler import fetch_reviews, parse_product_no  # noqa: E402
from sentiment import analyze  # noqa: E402

ORDER = ["긍정", "부정", "중립"]
MAX_LIMIT = 500  # 서버 실행 시간 제한 안에 끝나도록


def top_words(df: pd.DataFrame, col: str, n: int = 8) -> list[list]:
    words = df[col].fillna("").str.split(", ").explode().str.strip()
    words = words[words != ""].str.replace(r"\s+", "", regex=True)
    return [[w, int(c)] for w, c in words.value_counts().head(n).items()]


def run_analysis(url: str, limit: int, sort: str) -> pd.DataFrame:
    product_no = parse_product_no(url)
    df = fetch_reviews(product_no, limit, sort, delay=0.15)
    if df.empty:
        return df
    result = df["내용"].apply(analyze).apply(pd.Series)
    return pd.concat([df.reset_index(drop=True), result], axis=1)


def to_payload(df: pd.DataFrame) -> dict:
    counts = df["sentiment"].value_counts().reindex(ORDER, fill_value=0)
    n = len(df)
    top = df.sort_values("도움돼요", ascending=False).iloc[0]
    return {
        "product": str(df["상품"].mode().iat[0]),
        "total": n,
        "counts": {k: int(v) for k, v in counts.items()},
        "percent": {k: round(v / n * 100, 1) for k, v in counts.items()},
        "period": [f"{df['작성일'].min():%Y-%m-%d}", f"{df['작성일'].max():%Y-%m-%d}"],
        "avgLength": round(float(df["내용"].str.len().mean()), 1),
        "topLiked": {"likes": int(top["도움돼요"]), "sentiment": top["sentiment"],
                     "content": top["내용"]},
        "topPositive": top_words(df, "pos_words"),
        "topNegative": top_words(df, "neg_words"),
        "reviews": [
            {"date": f"{r['작성일']:%Y-%m-%d}" if pd.notna(r["작성일"]) else "",
             "content": r["내용"], "sentiment": r["sentiment"], "score": r["score"],
             "pos": r["pos_words"], "neg": r["neg_words"], "likes": int(r["도움돼요"])}
            for _, r in df.iterrows()
        ],
    }


class handler(BaseHTTPRequestHandler):
    def _send(self, status: int, body: bytes, ctype: str, extra: dict | None = None):
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Cache-Control", "s-maxage=600, stale-while-revalidate=600")
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def _error(self, status: int, msg: str):
        self._send(status, json.dumps({"error": msg}, ensure_ascii=False).encode(),
                   "application/json; charset=utf-8")

    def do_GET(self):
        q = parse_qs(urlparse(self.path).query)
        url = q.get("url", [""])[0]
        sort = q.get("sort", ["RECENTLY"])[0]
        if sort not in ("RECENTLY", "RECOMMEND"):
            sort = "RECENTLY"
        try:
            limit = max(10, min(MAX_LIMIT, int(q.get("limit", ["300"])[0])))
        except ValueError:
            limit = 300
        try:
            df = run_analysis(url, limit, sort)
        except ValueError as e:
            return self._error(400, str(e))
        except Exception as e:  # 컬리 서버 오류 등
            return self._error(502, f"후기를 가져오지 못했습니다: {e}")
        if df.empty:
            return self._error(404, "가져온 후기가 없습니다.")

        if q.get("format", [""])[0] == "xlsx":
            from excel_export import save_excel
            buf = io.BytesIO()
            name = str(df["상품"].mode().iat[0])
            save_excel(df, buf, name)
            fname = quote(f"후기분석_{name}.xlsx")
            return self._send(
                200, buf.getvalue(),
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                {"Content-Disposition": f"attachment; filename*=UTF-8''{fname}"})

        body = json.dumps(to_payload(df), ensure_ascii=False).encode()
        self._send(200, body, "application/json; charset=utf-8")
