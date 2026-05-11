# 현대자동차 영업 통합 관리 앱

## 🚀 5분 배포 가이드 (Vercel 무료)

### 방법 1: GitHub + Vercel (권장)

#### 1단계. GitHub 업로드
1. https://github.com 접속 → 로그인 (없으면 무료 가입)
2. 우측 상단 **+** → **New repository**
3. Repository name: `hyundai-sales-app`
4. **Private** 선택 (보안)
5. **Create repository** 클릭
6. 이 폴더의 모든 파일을 업로드

**파일 업로드 방법:**
- "uploading an existing file" 링크 클릭
- 이 폴더 전체를 드래그 앤 드롭
- **Commit changes** 클릭

#### 2단계. Vercel 배포
1. https://vercel.com 접속 → **GitHub으로 로그인**
2. **Add New Project** 클릭
3. `hyundai-sales-app` 선택 → **Import**
4. Framework Preset: **Create React App** 선택
5. **Deploy** 클릭
6. 2~3분 후 `https://hyundai-sales-app-xxx.vercel.app` 주소 생성!

### 방법 2: Netlify Drop (가장 빠름, 1분)

1. 터미널에서 빌드:
   ```bash
   npm install
   npm run build
   ```
2. https://app.netlify.com/drop 접속
3. `build` 폴더를 페이지에 드래그 앤 드롭
4. 즉시 URL 생성!

---

## 📱 홈 화면에 앱으로 추가

### 아이폰
1. Safari에서 생성된 URL 열기
2. 하단 공유 버튼 (□↑) 탭
3. **홈 화면에 추가** → **추가**

### 안드로이드
1. Chrome에서 URL 열기
2. 우측 상단 메뉴 (⋮) 탭
3. **앱 설치** 또는 **홈 화면에 추가**

### 아이패드
1. Safari에서 URL 열기
2. 상단 공유 버튼 탭
3. **홈 화면에 추가**

---

## ✨ 주요 기능

- 가망고객 관리 (등록·수정·삭제·검색·필터)
- 상담 내역 시간순 누적 + 사진 첨부
- 희망 연락일·계약일 자동 알림
- 패드·핸드폰 실시간 동기화
- 계약 고객 진행 단계 6단계 체크리스트
- 차량 수당·지출·순마진 자동 계산
- 월별 수익 차트
- 2026년 5월 차종별 프로모션 정리

---

## 🔧 로컬 개발 실행

```bash
npm install
npm start
```

브라우저에서 http://localhost:3000 열기
