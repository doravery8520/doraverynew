"""분석 결과를 꾸며진 엑셀(.xlsx) 파일로 저장합니다.

시트 구성
- 요약: 긍정/부정/중립 개수·비율 표 + 엑셀 파이차트 + 막대차트
- 후기 목록: 판정별 색칠, 줄바꿈, 필터, 첫 줄 고정
- 자주 나온 표현: 긍정/부정 단어 순위
"""
import pandas as pd
from openpyxl.chart import BarChart, PieChart, Reference
from openpyxl.chart.label import DataLabelList
from openpyxl.chart.series import DataPoint
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

HEX = {"긍정": "2E7D32", "부정": "C62828", "중립": "9E9E9E"}
TINT = {"긍정": "E8F5E9", "부정": "FFEBEE", "중립": "F5F5F5"}
HEADER_FILL = PatternFill("solid", fgColor="5F0080")  # 컬리 보라색
HEADER_FONT = Font(bold=True, color="FFFFFF", size=11)
THIN = Side(style="thin", color="DDDDDD")
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)


def _top_words(df: pd.DataFrame, col: str, n: int = 15) -> pd.Series:
    words = df[col].fillna("").str.split(", ").explode().str.strip()
    words = words[words != ""].str.replace(r"\s+", "", regex=True)
    return words.value_counts().head(n)


def _style_header(ws, row: int, ncols: int, start_col: int = 1):
    for c in range(start_col, start_col + ncols):
        cell = ws.cell(row=row, column=c)
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = BORDER


def save_excel(df: pd.DataFrame, path: str, product_name: str = "") -> None:
    order = ["긍정", "부정", "중립"]
    counts = df["sentiment"].value_counts().reindex(order, fill_value=0)
    summary = pd.DataFrame({
        "판정": order,
        "건수": counts.values,
        "비율": (counts / max(len(df), 1)).values,
    })

    reviews = pd.DataFrame({
        "판정": df["sentiment"],
        "점수": df["score"],
        "작성일": df["작성일"].dt.strftime("%Y-%m-%d %H:%M"),
        "작성자": df["작성자"],
        "도움돼요": df["도움돼요"],
        "후기 내용": df["내용"],
        "긍정 표현": df["pos_words"],
        "부정 표현": df["neg_words"],
    })

    pos, neg = _top_words(df, "pos_words"), _top_words(df, "neg_words")
    words = pd.DataFrame({
        "순위": range(1, 16),
        "긍정 표현": list(pos.index) + [""] * (15 - len(pos)),
        "긍정 횟수": list(pos.values) + [None] * (15 - len(pos)),
        "부정 표현": list(neg.index) + [""] * (15 - len(neg)),
        "부정 횟수": list(neg.values) + [None] * (15 - len(neg)),
    })

    with pd.ExcelWriter(path, engine="openpyxl") as xw:
        summary.to_excel(xw, sheet_name="요약", index=False, startrow=3)
        reviews.to_excel(xw, sheet_name="후기 목록", index=False)
        words.to_excel(xw, sheet_name="자주 나온 표현", index=False)
        wb = xw.book

        # ── 요약 시트 ──
        ws = wb["요약"]
        ws["A1"] = "컬리 후기 감성 분석 결과"
        ws["A1"].font = Font(bold=True, size=18, color="5F0080")
        period = f"{df['작성일'].min():%Y-%m-%d} ~ {df['작성일'].max():%Y-%m-%d}"
        ws["A2"] = f"{product_name}  |  총 {len(df)}건  |  기간 {period}"
        ws["A2"].font = Font(size=11, color="666666")
        _style_header(ws, 4, 3)
        for i, label in enumerate(order):
            r = 5 + i
            for c in range(1, 4):
                cell = ws.cell(row=r, column=c)
                cell.border = BORDER
                cell.fill = PatternFill("solid", fgColor=TINT[label])
                cell.alignment = Alignment(horizontal="center")
            ws.cell(row=r, column=1).font = Font(bold=True, color=HEX[label])
            ws.cell(row=r, column=3).number_format = "0.0%"
        ws.cell(row=8, column=1, value="합계").font = Font(bold=True)
        ws.cell(row=8, column=2, value="=SUM(B5:B7)").font = Font(bold=True)
        for c in (1, 2):
            ws.cell(row=8, column=c).alignment = Alignment(horizontal="center")
        for col, w in zip("ABC", (14, 12, 12)):
            ws.column_dimensions[col].width = w

        pie = PieChart()
        pie.title = "긍정 / 부정 / 중립 비율"
        pie.add_data(Reference(ws, min_col=2, min_row=4, max_row=7), titles_from_data=True)
        pie.set_categories(Reference(ws, min_col=1, min_row=5, max_row=7))
        for idx, label in enumerate(order):
            pt = DataPoint(idx=idx)
            pt.graphicalProperties.solidFill = HEX[label]
            pt.graphicalProperties.line.solidFill = "FFFFFF"
            pie.series[0].dPt.append(pt)
        pie.dataLabels = DataLabelList()
        pie.dataLabels.showPercent = True
        pie.dataLabels.showCatName = True
        pie.height, pie.width = 9, 13
        ws.add_chart(pie, "E2")

        # ── 후기 목록 시트 ──
        ws = wb["후기 목록"]
        _style_header(ws, 1, reviews.shape[1])
        widths = (8, 7, 17, 10, 9, 70, 28, 28)
        for i, w in enumerate(widths, start=1):
            ws.column_dimensions[get_column_letter(i)].width = w
        for r, label in enumerate(reviews["판정"], start=2):
            fill = PatternFill("solid", fgColor=TINT[label])
            for c in range(1, reviews.shape[1] + 1):
                cell = ws.cell(row=r, column=c)
                cell.fill = fill
                cell.border = BORDER
                cell.alignment = Alignment(vertical="top", wrap_text=c in (6, 7, 8),
                                           horizontal="center" if c <= 5 else "left")
            ws.cell(row=r, column=1).font = Font(bold=True, color=HEX[label])
        ws.freeze_panes = "A2"
        ws.auto_filter.ref = ws.dimensions

        # ── 자주 나온 표현 시트 ──
        ws = wb["자주 나온 표현"]
        _style_header(ws, 1, words.shape[1])
        for col, w in zip("ABCDE", (7, 16, 11, 16, 11)):
            ws.column_dimensions[col].width = w
        for r in range(2, 17):
            for c in range(1, 6):
                cell = ws.cell(row=r, column=c)
                cell.border = BORDER
                cell.alignment = Alignment(horizontal="center")
            ws.cell(row=r, column=2).font = Font(color=HEX["긍정"])
            ws.cell(row=r, column=4).font = Font(color=HEX["부정"])

        for title, cat_col, val_col, n, color, anchor in (
            ("긍정 표현 Top", 2, 3, len(pos), HEX["긍정"], "G2"),
            ("부정 표현 Top", 4, 5, len(neg), HEX["부정"], "G20"),
        ):
            if n == 0:
                continue
            bar = BarChart()
            bar.type = "bar"
            bar.title = title
            bar.legend = None
            bar.add_data(Reference(ws, min_col=val_col, min_row=1, max_row=1 + n),
                         titles_from_data=True)
            bar.set_categories(Reference(ws, min_col=cat_col, min_row=2, max_row=1 + n))
            bar.series[0].graphicalProperties.solidFill = color
            bar.y_axis.majorGridlines = None
            bar.x_axis.scaling.orientation = "maxMin"  # 1위가 위로
            bar.height, bar.width = 8.5, 14
            ws.add_chart(bar, anchor)
