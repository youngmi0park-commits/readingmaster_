# 📖 Daily Reading (데일리 리딩)

한국 초등학생을 위한 매일 영어 독서 앱 — **B 모드 디자인**

> 동화책 느낌 + 책벌레 마스코트 '초롱이' + 레벨/XP + 모험지도

## 🔗 요일 테스트

URL에 `?day=mon` 등을 붙이면 해당 요일 화면을 볼 수 있어요:
- `?day=mon` · `?day=tue` · `?day=wed` — Fiction 지문
- `?day=thu` · `?day=fri` — Nonfiction 지문
- `?day=sat` · `?day=sun` — 주말 휴식 화면

예: `https://<username>.github.io/<repo>/?day=mon`

## 🚀 GitHub Pages 배포 방법

1. **새 리포지토리 생성** (예: `daily-reading-demo`)
2. 이 폴더의 모든 파일을 리포지토리 루트에 업로드:
   - `index.html`
   - `app.jsx`
   - `README.md`
3. **Settings → Pages → Source**: `Deploy from a branch` / `main` / `/ (root)` 선택 후 저장
4. 1–2분 후 `https://<username>.github.io/<repo-name>/` 에서 확인!

## 📁 파일 구조

```
github-deploy/
├── index.html      # 진입점 (React + Babel CDN, 폰트)
├── app.jsx         # 메인 컴포넌트 (단일 파일)
└── README.md
```

## ✨ 주요 기능

| 화면 | 설명 |
|---|---|
| 🗺 **홈** | 주간 모험지도 + 마스코트 말풍선 + 3스탯 (책/단어/레벨) |
| 📖 **읽기** | 진행 도트 + 노란 하이라이트 단어 툴팁 + 마스코트 힌트 |
| 💬 **퀴즈** | 초롱이가 말풍선으로 3문제 출제 (literal/inferential/vocabulary) |
| ⬆️ **결과** | 레벨업 배지 + XP 진행바 + 통계 + 답 확인 + 오늘의 단어 |
| 🌿 **주말** | 토/일은 휴식 — 다음 월요일 안내 |

## ⚙️ 기술 스택

- **React 18** + **Babel Standalone** (빌드 없이 CDN만으로 동작)
- **localStorage** — 학습 기록 · streak · XP 영구 저장
- **폰트**: Nunito + Gaegu (Google Fonts)
- **데모 모드**: API 없이 샘플 지문(Fiction 1개 / Nonfiction 1개)으로 동작

## 🔧 실제 API 연동하려면

`app.jsx`의 `fetchContent` 함수를 원본 `fetch("https://api.anthropic.com/...")` 호출로 교체하고 백엔드 프록시를 경유하세요 (브라우저에서 직접 호출 시 CORS + API 키 노출 문제).

## 🎨 디자인 시스템 — B 모드

- **팔레트**: 크림 베이스(`#FFF9F2`) + 주황 주조(`#FF8A65`) + 보라(이야기) / 파랑(비문학) 장르 구분
- **버튼**: 둥근 모서리 + 3D 그림자 (`box-shadow: 0 4px 0 deep`)
- **마스코트**: 녹색 책벌레 초롱이, 5가지 표정 (happy / excited / thinking / sleepy / reading)
- **게이미피케이션**: 문제당 +10 XP, 레벨업 시스템, 주간 streak

---

데모 링크를 공유하면 앱을 바로 체험할 수 있어요! 🌟
