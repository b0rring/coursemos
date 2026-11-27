# 코스모스

개인이 운영하는 투어 플랫폼 (Hackathon entry 2)

- `app/` Expo 앱 (Expo Router). 실행: `cd app && npx expo start`
- `app/app/` 화면, `app/components/` 공용 부품, `app/lib/` 데이터와 로그인
- `server/` 서버 (AI 기능을 붙일 때 만든다)

## 서버 실행
- `cd server && pip install -r requirements.txt && uvicorn main:app --host 0.0.0.0 --port 8000`
- `server/.env.example`을 `server/.env`로 복사해 `GEMINI_API_KEY`를 채운다
- 폰에서 접속: `cloudflared tunnel --url http://127.0.0.1:8000` 로 나온 주소를 `app/.env`의 `EXPO_PUBLIC_API_URL`에 넣는다
