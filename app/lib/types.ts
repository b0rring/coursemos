// 서버와 주고받는 모양. 사람은 서버가 붙여 준 id(글자)로 구분한다.
export type Stop = { name: string; lat: number; lng: number }; // 코스의 한 장소
export type Tour = {
  id: string;
  title: string;
  region: string;
  price: number; // 1인, 원
  days: string; // 예: 당일, 1박 2일
  capacity: number;
  plan: string;
  host: string; // 진행자 이름
  hostId: string; // 진행자의 사용자 id
  business: boolean; // 사업자 표시 (투어 글 우측 상단에 붙는다)
  popularity: number; // 인기도 (확정된 신청과 후기로 오른다)
  hue: number; // 사진이 없을 때 바탕색
  photos: string[]; // 서버에 올린 사진 주소(/files/...)
  stops: Stop[]; // 지도에 찍은 코스, 순서대로
  weekdays: number[]; // 진행하는 요일 (0=일 ... 6=토), 날짜에서 서버가 구한다
  date: string; // 2026-12-05 (예전에 올린 투어는 빈 글)
  time: string; // 10:00
  closed: boolean; // 한 팀이 결제하면 마감
  favs: number; // 찜한 사람 수
};
// 여행 기록: 시군구 한 칸에 올린 사진 한 장
export type TravelRecord = { id: string; userId: string; sido: string; sigungu: string; photo: string; at: number };
// 코스 구인글: 여행자가 "이런 코스를 알려 주세요"를 올린다
export type TravelRequest = { id: string; ownerId: string; owner: string; region: string; title: string; body: string; date: string; days: string; budget: number; people: number; closed: boolean; at: number; timeFrom: string; timeTo: string; photos: string[] };
export type AppStatus = '대기' | '확정' | '취소';
export type Application = { id: string; tourId: string; people: number; at: number; status: AppStatus; userId: string; name: string; amount: number; method: string };
export type Review = { id: string; tourId: string; userId: string; author: string; rating: number; text: string; at: number };

export const KINDS = ['여행 이야기', '팁', '상담'] as const;
export type Kind = (typeof KINDS)[number];
export type Comment = { id: string; author: string; text: string; at: number };
export type Post = {
  id: string;
  title: string;
  kind: Kind;
  region: string; // 예: 서울 종로구
  tags: string[]; // 해시태그, 최대 5개
  body: string;
  photos: string[];
  hue: number;
  author: string;
  authorId: string;
  at: number;
  likedBy: string[]; // 공감한 사람의 id
  comments: Comment[];
};

export type Msg = { id: string; mine: boolean; text: string; at: number; warn: string; read: boolean }; // read: 내가 보낸 말을 상대가 읽었는지 // warn: 위험하다고 본 이유 (양쪽에게 보인다)
export type Room = { id: string; withId: string; withName: string; tourTitle: string; unread: number; msgs: Msg[] };
export type Note = { id: string; text: string; link: string; at: number; read: boolean };
export type User = { id: string; email: string; name: string; bio: string; avatar: string };
// 다른 사람에게 보여도 되는 정보 (이메일은 없다). done은 진행을 마친(확정된) 투어 수
export type PublicUser = { id: string; name: string; bio: string; avatar: string; done: number };
