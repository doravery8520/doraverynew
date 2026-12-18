"""컬리 후기 감성 분석기 (PyQt6 + Pandas + matplotlib)

실행: python app.py
"""
import os
import re
import sys

import matplotlib
matplotlib.use("QtAgg")
import matplotlib.pyplot as plt
import pandas as pd
from matplotlib import font_manager
from matplotlib.backends.backend_qtagg import FigureCanvasQTAgg as FigureCanvas
from matplotlib.figure import Figure
from PyQt6.QtCore import QEasingCurve, QPropertyAnimation, Qt, QThread, QTimer, pyqtSignal
from PyQt6.QtGui import QColor, QFont, QIcon
from PyQt6.QtWidgets import (
    QApplication, QButtonGroup, QComboBox, QFileDialog, QFrame, QGraphicsDropShadowEffect,
    QGraphicsOpacityEffect, QHBoxLayout, QHeaderView, QLabel, QLineEdit, QMainWindow,
    QMessageBox, QProgressBar, QPushButton, QSpinBox, QSplitter, QTableWidget,
    QTableWidgetItem, QVBoxLayout, QWidget,
)

from crawler import fetch_reviews, parse_product_no
from excel_export import save_excel
from sentiment import analyze

# 한글이 네모로 깨지지 않도록 설치된 한글 글꼴을 골라 씀
_installed = {f.name for f in font_manager.fontManager.ttflist}
FONT = next((f for f in ("Malgun Gothic", "AppleGothic", "NanumGothic") if f in _installed),
            "sans-serif")
plt.rcParams["font.family"] = FONT
plt.rcParams["axes.unicode_minus"] = False

DEFAULT_URL = "https://www.kurly.com/goods/5062316?collectionCode=catg-best-fruit"
ORDER = ["긍정", "부정", "중립"]
COLORS = {"긍정": "#22C55E", "부정": "#F43F5E", "중립": "#94A3B8"}
ROW_TINT = {"긍정": "#13251D", "부정": "#2B1520", "중립": "#1C1C2C"}
BG, CARD, TEXT, SUB = "#0D0D17", "#171728", "#E8E8F4", "#8A8AA8"


def resource_path(name: str) -> str:
    """PyInstaller로 묶었을 때도 아이콘 같은 파일을 찾을 수 있게 해 줍니다."""
    base = getattr(sys, "_MEIPASS", os.path.dirname(os.path.abspath(__file__)))
    return os.path.join(base, name)


STYLE = f"""
* {{ font-family: '{FONT}'; color: {TEXT}; }}
QMainWindow, #root {{ background: {BG}; }}
#header {{
    border-radius: 18px;
    background: qlineargradient(x1:0, y1:0, x2:1, y2:1,
        stop:0 #5F0080, stop:0.55 #9D2BD6, stop:1 #FF5FA2);
}}
#title {{ font-size: 26px; font-weight: 800; color: white; background: transparent; }}
#subtitle {{ font-size: 13px; color: rgba(255,255,255,0.85); background: transparent; }}
#card {{ background: {CARD}; border-radius: 16px; border: 1px solid #26263D; }}
QLabel {{ background: transparent; }}
#fieldLabel {{ color: {SUB}; font-size: 12px; font-weight: 600; }}
QLineEdit, QSpinBox, QComboBox {{
    background: #0F0F1E; border: 1px solid #2E2E4A; border-radius: 10px;
    padding: 8px 12px; font-size: 13px; selection-background-color: #9D2BD6;
}}
QLineEdit:focus, QSpinBox:focus, QComboBox:focus {{ border: 1px solid #B14BF4; }}
QComboBox::drop-down {{ border: none; width: 24px; }}
QComboBox QAbstractItemView {{
    background: #1B1B30; border: 1px solid #2E2E4A; selection-background-color: #5F0080;
}}
QSpinBox::up-button, QSpinBox::down-button {{ width: 18px; border: none; background: transparent; }}
QPushButton {{
    border: none; border-radius: 10px; padding: 10px 18px; font-size: 13px; font-weight: 700;
}}
#primary {{
    color: white;
    background: qlineargradient(x1:0, y1:0, x2:1, y2:0, stop:0 #7B2FF7, stop:1 #F107A3);
}}
#primary:hover {{
    background: qlineargradient(x1:0, y1:0, x2:1, y2:0, stop:0 #8F4BFF, stop:1 #FF3DBB);
}}
#primary[running="true"] {{
    background: qlineargradient(x1:0, y1:0, x2:1, y2:0, stop:0 #F97316, stop:1 #EF4444);
}}
#excel {{ color: white; background: #16A34A; }}
#excel:hover {{ background: #22C55E; }}
#ghost {{ background: transparent; border: 1px solid #3A3A5C; color: #C9C9E0; }}
#ghost:hover {{ border-color: #B14BF4; color: white; }}
QPushButton:disabled {{ background: #23233A; color: #55556F; border: none; }}
QProgressBar {{
    background: #1A1A2E; border: none; border-radius: 5px; height: 10px;
    text-align: center; font-size: 1px; color: transparent;
}}
QProgressBar::chunk {{
    border-radius: 5px;
    background: qlineargradient(x1:0, y1:0, x2:1, y2:0, stop:0 #7B2FF7, stop:0.5 #F107A3, stop:1 #FFB347);
}}
#status {{ color: {SUB}; font-size: 12px; }}
#statTitle {{ color: {SUB}; font-size: 12px; font-weight: 700; letter-spacing: 1px; }}
#statValue {{ font-size: 30px; font-weight: 800; }}
#statSub {{ color: {SUB}; font-size: 12px; }}
#seg {{
    background: #0F0F1E; border: 1px solid #2E2E4A; color: {SUB};
    padding: 7px 16px; border-radius: 9px; font-weight: 600;
}}
#seg:checked {{
    color: white; border: none;
    background: qlineargradient(x1:0, y1:0, x2:1, y2:0, stop:0 #7B2FF7, stop:1 #F107A3);
}}
QTableWidget {{
    background: {CARD}; border: none; gridline-color: #24243A; font-size: 13px;
    selection-background-color: #4C1D95; selection-color: white;
}}
QHeaderView::section {{
    background: #20203A; color: #C4B5FD; border: none; padding: 8px; font-weight: 700;
}}
QTableCornerButton::section {{ background: #20203A; border: none; }}
QScrollBar:vertical {{ background: transparent; width: 10px; margin: 2px; }}
QScrollBar::handle:vertical {{ background: #3A3A5C; border-radius: 4px; min-height: 30px; }}
QScrollBar::handle:vertical:hover {{ background: #9D2BD6; }}
QScrollBar::add-line, QScrollBar::sub-line {{ height: 0; }}
QSplitter::handle {{ background: transparent; width: 10px; }}
#summary {{ color: #C9C9E0; font-size: 12px; }}
QToolTip {{ background: #1B1B30; color: white; border: 1px solid #5F0080; }}
"""


def glow(widget: QWidget, color: str = "#000000", blur: int = 28, alpha: int = 160):
    eff = QGraphicsDropShadowEffect(widget)
    c = QColor(color)
    c.setAlpha(alpha)
    eff.setColor(c)
    eff.setBlurRadius(blur)
    eff.setOffset(0, 4)
    widget.setGraphicsEffect(eff)


def card() -> QFrame:
    f = QFrame()
    f.setObjectName("card")
    return f


class StatCard(QFrame):
    """큰 숫자가 0부터 올라가는 통계 카드."""

    def __init__(self, title: str, color: str, icon: str):
        super().__init__()
        self.setObjectName("card")
        self.color = color
        self.setStyleSheet(f"#card {{ border-left: 4px solid {color}; }}")
        lay = QVBoxLayout(self)
        lay.setContentsMargins(18, 14, 18, 14)
        lay.setSpacing(2)
        t = QLabel(f"{icon}  {title}")
        t.setObjectName("statTitle")
        self.value = QLabel("–")
        self.value.setObjectName("statValue")
        self.value.setStyleSheet(f"color: {color};")
        self.sub = QLabel(" ")
        self.sub.setObjectName("statSub")
        lay.addWidget(t)
        lay.addWidget(self.value)
        lay.addWidget(self.sub)
        glow(self, color, blur=30, alpha=70)
        self._target, self._cur = 0, 0
        self._timer = QTimer(self)
        self._timer.timeout.connect(self._tick)

    def animate_to(self, value: int, sub: str):
        self._target, self._cur = value, 0
        self.sub.setText(sub)
        self._step = max(1, value // 30)
        self._timer.start(18)

    def _tick(self):
        self._cur = min(self._target, self._cur + self._step)
        self.value.setText(f"{self._cur:,}")
        if self._cur >= self._target:
            self._timer.stop()


class CrawlWorker(QThread):
    """화면이 멈추지 않도록 후기 수집은 별도 스레드에서 실행합니다."""
    progress = pyqtSignal(int, int)
    done = pyqtSignal(object)
    failed = pyqtSignal(str)

    def __init__(self, product_no: str, limit: int, sort: str):
        super().__init__()
        self.product_no, self.limit, self.sort = product_no, limit, sort
        self._stop = False

    def stop(self):
        self._stop = True

    def run(self):
        try:
            df = fetch_reviews(self.product_no, self.limit, self.sort,
                               progress=self.progress.emit,
                               should_stop=lambda: self._stop)
            self.done.emit(df)
        except Exception as e:  # 네트워크 오류 등은 화면에 알려줌
            self.failed.emit(str(e))


class MainWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("컬리 후기 감성 분석기")
        if os.path.exists(resource_path("icon.ico")):
            self.setWindowIcon(QIcon(resource_path("icon.ico")))
        self.resize(1440, 900)
        self.df: pd.DataFrame | None = None
        self.worker: CrawlWorker | None = None
        self.product_name = ""

        root = QWidget()
        root.setObjectName("root")
        v = QVBoxLayout(root)
        v.setContentsMargins(20, 18, 20, 18)
        v.setSpacing(14)
        self.setCentralWidget(root)

        # ── 헤더 배너 ──
        header = QFrame()
        header.setObjectName("header")
        header.setFixedHeight(92)
        hl = QHBoxLayout(header)
        hl.setContentsMargins(26, 12, 26, 12)
        tbox = QVBoxLayout()
        title = QLabel("🍊  KURLY REVIEW ANALYZER")
        title.setObjectName("title")
        self.subtitle = QLabel("컬리 상품 후기를 모아 긍정·부정 의견을 한눈에 보여 드려요")
        self.subtitle.setObjectName("subtitle")
        tbox.addWidget(title)
        tbox.addWidget(self.subtitle)
        hl.addLayout(tbox, 1)
        badge = QLabel("Pandas · matplotlib · PyQt6")
        badge.setStyleSheet("background: rgba(255,255,255,0.18); color: white; border-radius: 12px;"
                            " padding: 6px 14px; font-size: 12px; font-weight: 700;")
        hl.addWidget(badge, 0, Qt.AlignmentFlag.AlignVCenter)
        glow(header, "#9D2BD6", blur=40, alpha=120)
        v.addWidget(header)

        # ── 입력 카드 ──
        inp = card()
        il = QVBoxLayout(inp)
        il.setContentsMargins(18, 14, 18, 14)
        il.setSpacing(10)
        row = QHBoxLayout()
        row.setSpacing(10)

        def field(label: str, w: QWidget, stretch: int = 0):
            box = QVBoxLayout()
            box.setSpacing(4)
            lb = QLabel(label)
            lb.setObjectName("fieldLabel")
            box.addWidget(lb)
            box.addWidget(w)
            row.addLayout(box, stretch)

        self.url_edit = QLineEdit(DEFAULT_URL)
        self.url_edit.setPlaceholderText("https://www.kurly.com/goods/…")
        self.count_spin = QSpinBox()
        self.count_spin.setRange(10, 2000)
        self.count_spin.setSingleStep(50)
        self.count_spin.setValue(300)
        self.count_spin.setSuffix(" 건")
        self.count_spin.setMinimumWidth(110)
        self.sort_combo = QComboBox()
        self.sort_combo.addItem("최신순", "RECENTLY")
        self.sort_combo.addItem("추천순", "RECOMMEND")
        self.sort_combo.setMinimumWidth(100)
        field("상품 주소", self.url_edit, 1)
        field("수집 개수", self.count_spin)
        field("정렬", self.sort_combo)

        btns = QVBoxLayout()
        btns.addStretch()
        bl = QHBoxLayout()
        bl.setSpacing(8)
        self.start_btn = QPushButton("🚀  분석 시작")
        self.start_btn.setObjectName("primary")
        self.start_btn.setMinimumWidth(140)
        self.start_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.start_btn.clicked.connect(self.start_or_stop)
        glow(self.start_btn, "#F107A3", blur=24, alpha=110)
        self.excel_btn = QPushButton("📊  엑셀 저장")
        self.excel_btn.setObjectName("excel")
        self.excel_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.excel_btn.clicked.connect(self.save_xlsx)
        self.csv_btn = QPushButton("CSV")
        self.csv_btn.setObjectName("ghost")
        self.csv_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.csv_btn.clicked.connect(self.save_csv)
        for b in (self.start_btn, self.excel_btn, self.csv_btn):
            bl.addWidget(b)
        btns.addLayout(bl)
        row.addLayout(btns)
        il.addLayout(row)

        self.progress = QProgressBar()
        self.progress.setValue(0)
        self.progress.setFixedHeight(10)
        self.status = QLabel("주소를 확인하고 [분석 시작]을 눌러 주세요.")
        self.status.setObjectName("status")
        il.addWidget(self.progress)
        il.addWidget(self.status)
        v.addWidget(inp)

        # ── 통계 카드 ──
        stats = QHBoxLayout()
        stats.setSpacing(14)
        self.card_total = StatCard("전체 후기", "#A78BFA", "📝")
        self.card_pos = StatCard("긍정", COLORS["긍정"], "😊")
        self.card_neg = StatCard("부정", COLORS["부정"], "😞")
        self.card_neu = StatCard("중립", COLORS["중립"], "😐")
        for c in (self.card_total, self.card_pos, self.card_neg, self.card_neu):
            stats.addWidget(c)
        v.addLayout(stats)

        # ── 왼쪽: 차트 카드 ──
        left = card()
        lv = QVBoxLayout(left)
        lv.setContentsMargins(12, 12, 12, 12)
        tabs = QHBoxLayout()
        tabs.setSpacing(6)
        self.chart_group = QButtonGroup(self)
        for i, (name, mode) in enumerate((("🍩  감성 분포", "pie"), ("📊  자주 나온 표현", "words"))):
            b = QPushButton(name)
            b.setObjectName("seg")
            b.setCheckable(True)
            b.setChecked(i == 0)
            b.setProperty("mode", mode)
            b.setCursor(Qt.CursorShape.PointingHandCursor)
            self.chart_group.addButton(b)
            tabs.addWidget(b)
        tabs.addStretch()
        self.chart_group.buttonClicked.connect(lambda _: self.draw_charts())
        lv.addLayout(tabs)
        self.figure = Figure(figsize=(6, 7), facecolor=CARD, layout="constrained")
        self.canvas = FigureCanvas(self.figure)
        self.canvas.setStyleSheet(f"background: {CARD};")
        self.summary = QLabel()
        self.summary.setObjectName("summary")
        self.summary.setWordWrap(True)
        self.summary.setMinimumHeight(54)
        lv.addWidget(self.canvas, 1)
        lv.addWidget(self.summary)

        # ── 오른쪽: 후기 표 카드 ──
        right = card()
        rv = QVBoxLayout(right)
        rv.setContentsMargins(14, 14, 14, 14)
        rv.setSpacing(10)
        fl = QHBoxLayout()
        fl.setSpacing(6)
        self.seg_group = QButtonGroup(self)
        for i, name in enumerate(["전체"] + ORDER):
            b = QPushButton(name)
            b.setObjectName("seg")
            b.setCheckable(True)
            b.setCursor(Qt.CursorShape.PointingHandCursor)
            b.setChecked(i == 0)
            self.seg_group.addButton(b)
            fl.addWidget(b)
        self.seg_group.buttonClicked.connect(self.fill_table)
        self.search_edit = QLineEdit()
        self.search_edit.setPlaceholderText("🔍  후기 내용 검색…")
        self.search_edit.textChanged.connect(self.fill_table)
        fl.addSpacing(8)
        fl.addWidget(self.search_edit, 1)
        self.count_label = QLabel("")
        self.count_label.setObjectName("status")
        fl.addWidget(self.count_label)
        rv.addLayout(fl)

        self.table = QTableWidget(0, 5)
        self.table.setHorizontalHeaderLabels(["판정", "점수", "작성일", "후기 내용", "찾은 표현"])
        hh = self.table.horizontalHeader()
        for i, width in ((0, 70), (1, 56), (2, 100)):
            hh.setSectionResizeMode(i, QHeaderView.ResizeMode.Fixed)
            self.table.setColumnWidth(i, width)
        hh.setSectionResizeMode(3, QHeaderView.ResizeMode.Stretch)
        hh.setSectionResizeMode(4, QHeaderView.ResizeMode.Interactive)
        self.table.setColumnWidth(4, 230)
        self.table.verticalHeader().setVisible(False)
        self.table.setShowGrid(False)
        self.table.setWordWrap(True)
        self.table.setEditTriggers(QTableWidget.EditTrigger.NoEditTriggers)
        self.table.setSelectionBehavior(QTableWidget.SelectionBehavior.SelectRows)
        rv.addWidget(self.table, 1)

        splitter = QSplitter(Qt.Orientation.Horizontal)
        splitter.addWidget(left)
        splitter.addWidget(right)
        splitter.setSizes([560, 840])
        v.addWidget(splitter, 1)

        self.set_save_enabled(False)
        self.draw_empty()

    # ── 수집 ──
    def set_save_enabled(self, on: bool):
        self.excel_btn.setEnabled(on)
        self.csv_btn.setEnabled(on)

    def set_running(self, running: bool):
        self.start_btn.setText("⏹  멈추기" if running else "🚀  분석 시작")
        self.start_btn.setProperty("running", "true" if running else "false")
        self.start_btn.style().unpolish(self.start_btn)
        self.start_btn.style().polish(self.start_btn)

    def start_or_stop(self):
        if self.worker and self.worker.isRunning():
            self.worker.stop()
            self.status.setText("멈추는 중… (지금까지 모은 후기로 분석합니다)")
            return
        try:
            product_no = parse_product_no(self.url_edit.text())
        except ValueError as e:
            QMessageBox.warning(self, "주소 오류", str(e))
            return
        limit = self.count_spin.value()
        self.progress.setRange(0, limit)
        self.progress.setValue(0)
        self.status.setText(f"상품 {product_no} 후기를 모으는 중…")
        self.set_running(True)
        self.set_save_enabled(False)
        self.worker = CrawlWorker(product_no, limit, self.sort_combo.currentData())
        self.worker.progress.connect(self.on_progress)
        self.worker.done.connect(self.on_done)
        self.worker.failed.connect(self.on_failed)
        self.worker.start()

    def on_progress(self, got: int, total: int):
        self.progress.setValue(got)
        self.status.setText(f"⏳ 후기 수집 중… {got} / {total} 건")

    def on_failed(self, msg: str):
        self.set_running(False)
        self.status.setText("❌ 수집 실패")
        QMessageBox.critical(self, "수집 실패", f"후기를 가져오지 못했습니다.\n\n{msg}")

    def on_done(self, df: pd.DataFrame):
        self.set_running(False)
        if df.empty:
            self.status.setText("가져온 후기가 없습니다.")
            return
        # ── Pandas 분석 ──
        result = df["내용"].apply(analyze).apply(pd.Series)
        self.df = pd.concat([df.reset_index(drop=True), result], axis=1)
        self.product_name = str(self.df["상품"].mode().iat[0]) if "상품" in self.df else ""
        self.subtitle.setText(f"📦  {self.product_name}")
        self.progress.setValue(self.progress.maximum())
        self.status.setText(f"✅ 후기 {len(self.df)}건 수집·분석 완료")
        self.set_save_enabled(True)
        self.update_stats()
        self.draw_charts()
        self.fill_table()

    def update_stats(self):
        df = self.df
        counts = df["sentiment"].value_counts().reindex(ORDER, fill_value=0)
        n = len(df)
        period = f"{df['작성일'].min():%m.%d} ~ {df['작성일'].max():%m.%d}"
        self.card_total.animate_to(n, f"기간 {period}")
        for c, k in ((self.card_pos, "긍정"), (self.card_neg, "부정"), (self.card_neu, "중립")):
            c.animate_to(int(counts[k]), f"전체의 {counts[k] / n * 100:.1f}%")

    # ── 차트 ──
    def draw_empty(self):
        self.figure.clear()
        ax = self.figure.add_subplot(111)
        ax.set_facecolor(CARD)
        ax.text(0.5, 0.42, "아직 분석한 후기가 없습니다", ha="center", va="center",
                fontsize=13, color=SUB)
        ax.axis("off")
        self.canvas.draw()

    def draw_charts(self):
        if self.df is None:
            return
        df = self.df
        self.figure.clear()
        self.figure.set_facecolor(CARD)
        ax = self.figure.add_subplot(111)
        ax.set_facecolor(CARD)
        if self.chart_group.checkedButton().property("mode") == "pie":
            self._draw_pie(ax, df)
        else:
            self._draw_words(ax)
        self.canvas.draw()
        self._fade_in(self.canvas)

        # 요약 문장
        avg_len = df["내용"].str.len().mean()
        top_like = df.sort_values("도움돼요", ascending=False).iloc[0]
        self.summary.setText(
            f"💬 평균 후기 길이 <b>{avg_len:.0f}자</b> · 가장 도움된 후기"
            f"({top_like['도움돼요']}명, <span style='color:{COLORS[top_like['sentiment']]}'>"
            f"{top_like['sentiment']}</span>): {top_like['내용'][:55]}…"
        )

    def _draw_pie(self, ax, df):
        """긍정/부정/중립 도넛(파이)차트"""
        counts = df["sentiment"].value_counts().reindex(ORDER, fill_value=0)
        counts = counts[counts > 0]
        wedges, _, autotexts = ax.pie(
            counts.values,
            colors=[COLORS[k] for k in counts.index],
            autopct=lambda p: f"{p:.1f}%" if p >= 3 else "",
            pctdistance=0.8, startangle=90, counterclock=False,
            explode=[0.03] * len(counts),
            wedgeprops={"width": 0.4, "edgecolor": CARD, "linewidth": 3},
            textprops={"fontsize": 12},
        )
        for t in autotexts:
            t.set_color("white")
            t.set_fontweight("bold")
        pos_pct = counts.get("긍정", 0) / len(df) * 100
        ax.text(0, 0.08, f"{pos_pct:.0f}%", ha="center", va="center",
                fontsize=38, fontweight="bold", color=COLORS["긍정"])
        ax.text(0, -0.22, "긍정 비율", ha="center", va="center", fontsize=13, color=SUB)
        ax.legend(wedges, [f"{k} {v}건" for k, v in counts.items()],
                  loc="upper center", bbox_to_anchor=(0.5, 0.02), ncol=len(counts),
                  frameon=False, fontsize=12, labelcolor=TEXT, handlelength=1.2)
        ax.set_title(f"후기 감성 분포  ·  총 {len(df)}건", fontsize=15,
                     fontweight="bold", color=TEXT, pad=12)
        ax.axis("equal")

    def _draw_words(self, ax):
        """자주 나온 긍정/부정 표현 Top 8 막대그래프"""
        pos = self._top_words("pos_words", 8)
        neg = self._top_words("neg_words", 8)
        labels = [f"+ {w}" for w in pos.index] + [f"- {w}" for w in neg.index]
        values = list(pos.values) + list(neg.values)
        colors = [COLORS["긍정"]] * len(pos) + [COLORS["부정"]] * len(neg)
        bars = ax.barh(labels[::-1], values[::-1], color=colors[::-1], height=0.7)
        for b, val in zip(bars, values[::-1]):
            ax.text(b.get_width() + max(values) * 0.01, b.get_y() + b.get_height() / 2,
                    f"{val}", va="center", fontsize=10, color=SUB)
        ax.axhline(len(neg) - 0.5, color="#3A3A5C", linewidth=1, linestyle="--")
        ax.set_title("자주 나온 표현  ·  긍정 / 부정 Top 8", fontsize=15,
                     fontweight="bold", color=TEXT, pad=12)
        ax.tick_params(axis="y", labelsize=11, colors=TEXT, length=0)
        ax.tick_params(axis="x", colors=SUB, labelsize=9)
        ax.grid(axis="x", color="#2A2A44", linewidth=0.8)
        ax.set_axisbelow(True)
        ax.margins(x=0.08)
        for side in ("top", "right", "left"):
            ax.spines[side].set_visible(False)
        ax.spines["bottom"].set_color("#2A2A44")

    def _fade_in(self, w: QWidget):
        eff = QGraphicsOpacityEffect(w)
        w.setGraphicsEffect(eff)
        self._anim = QPropertyAnimation(eff, b"opacity", self)
        self._anim.setDuration(600)
        self._anim.setStartValue(0.0)
        self._anim.setEndValue(1.0)
        self._anim.setEasingCurve(QEasingCurve.Type.OutCubic)
        self._anim.finished.connect(lambda: w.setGraphicsEffect(None))
        self._anim.start()

    def _top_words(self, col: str, n: int = 6) -> pd.Series:
        words = self.df[col].str.split(", ").explode().str.strip()
        words = words[words != ""].str.replace(r"\s+", "", regex=True)
        return words.value_counts().head(n)

    # ── 표 ──
    def fill_table(self, *_):
        if self.df is None:
            return
        df = self.df
        sel = self.seg_group.checkedButton().text()
        if sel != "전체":
            df = df[df["sentiment"] == sel]
        kw = self.search_edit.text().strip()
        if kw:
            df = df[df["내용"].str.contains(kw, regex=False)]
        self.count_label.setText(f"{len(df)}건")

        self.table.setRowCount(len(df))
        icon = {"긍정": "● 긍정", "부정": "● 부정", "중립": "● 중립"}
        for r, (_, row) in enumerate(df.iterrows()):
            found = " / ".join(x for x in (
                f"+ {row['pos_words']}" if row["pos_words"] else "",
                f"− {row['neg_words']}" if row["neg_words"] else "") if x)
            cells = [icon[row["sentiment"]], f"{row['score']:+g}",
                     f"{row['작성일']:%Y-%m-%d}" if pd.notna(row["작성일"]) else "",
                     row["내용"], found]
            for c, val in enumerate(cells):
                item = QTableWidgetItem(str(val))
                item.setBackground(QColor(ROW_TINT[row["sentiment"]]))
                if c in (0, 1):
                    item.setForeground(QColor(COLORS[row["sentiment"]]))
                    f = item.font()
                    f.setBold(True)
                    item.setFont(f)
                if c in (0, 1, 2):
                    item.setTextAlignment(Qt.AlignmentFlag.AlignCenter)
                if c == 4:
                    item.setForeground(QColor(SUB))
                if c == 3:
                    item.setToolTip(str(val))
                self.table.setItem(r, c, item)
        self.table.resizeRowsToContents()

    # ── 저장 ──
    def _default_name(self, ext: str) -> str:
        name = re.sub(r'[\\/:*?"<>|\[\]]', "", self.product_name).strip() or "kurly"
        return f"후기분석_{name}.{ext}"

    def save_xlsx(self):
        if self.df is None:
            return
        path, _ = QFileDialog.getSaveFileName(self, "엑셀 저장", self._default_name("xlsx"),
                                              "Excel 통합 문서 (*.xlsx)")
        if not path:
            return
        try:
            save_excel(self.df, path, self.product_name)
        except PermissionError:
            QMessageBox.warning(self, "저장 실패", "파일이 엑셀에서 열려 있으면 저장할 수 없어요.\n"
                                                   "엑셀을 닫고 다시 시도해 주세요.")
            return
        self.status.setText(f"📊 엑셀 저장 완료: {path}")
        if QMessageBox.question(self, "저장 완료", "엑셀 파일을 저장했어요. 지금 열어볼까요?") \
                == QMessageBox.StandardButton.Yes:
            os.startfile(path)

    def save_csv(self):
        if self.df is None:
            return
        path, _ = QFileDialog.getSaveFileName(self, "CSV 저장", self._default_name("csv"),
                                              "CSV (*.csv)")
        if path:
            self.df.to_csv(path, index=False, encoding="utf-8-sig")  # 엑셀에서 한글 안 깨지게
            self.status.setText(f"💾 CSV 저장 완료: {path}")


def main():
    if sys.platform == "win32":  # 작업표시줄에 파이썬 대신 이 앱 아이콘이 보이도록
        import ctypes
        ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID("kurly.review.analyzer")
    app = QApplication(sys.argv)
    app.setFont(QFont(FONT, 10))
    app.setStyleSheet(STYLE)
    w = MainWindow()
    w.show()
    sys.exit(app.exec())


if __name__ == "__main__":
    main()
