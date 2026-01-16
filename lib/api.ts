import axios, {
  AxiosError,
  AxiosHeaders,
  AxiosInstance,
  AxiosResponse,
  InternalAxiosRequestConfig
} from "axios";
import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";
import { store } from "../store";
import { clearToken, setToken } from "../store/authSlice";
import type { RootState } from "../store/index";

const extra: any =
  (Constants.expoConfig as any)?.extra ??
  (Constants as any)?.manifest?.extra ??
  {};

export const API_URL: string = (extra?.apiBaseUrl as string) ?? "https://api.smartgauge.co.kr";
export type PostInput = Omit<Post, "id" | "author" | "created_at" | "province" | "city" | "liked">;
export const api: AxiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 10000,
});
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = (store.getState() as RootState).auth.token;

  if (!config.headers) {
    config.headers = new AxiosHeaders();
  } else if (!(config.headers instanceof AxiosHeaders)) {
    config.headers = new AxiosHeaders(config.headers);
  }

  if (token) {
    (config.headers as AxiosHeaders).set("Authorization", `Bearer ${token}`);
  }
  return config;
});

api.interceptors.response.use(
  (res: AxiosResponse): AxiosResponse => res,
  async (error: AxiosError): Promise<never> => {
    if (error?.response?.status === 401) {
      // 401이 "진짜 로그아웃"을 의미하지 않을 때가 있어(앱 초기 로딩/헤더 미첨부 타이밍 등)
      // - Authorization 헤더가 없으면: SecureStore에서 세션을 복원해 1회 재시도
      // - Authorization 헤더가 있거나, 앱이 로그인 상태라고 믿는 경우에만: 세션 정리
      const originalConfig = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;

      // 원본 요청이 없으면 그대로 던짐
      if (!originalConfig) return Promise.reject(error);

      const hdrs =
        originalConfig.headers instanceof AxiosHeaders
          ? originalConfig.headers
          : new AxiosHeaders(originalConfig.headers);
      const authHeader = hdrs.get("Authorization") || hdrs.get("authorization");
      const hasAuthHeader = Boolean(authHeader);

      // 헤더가 없고 아직 재시도 전이면 SecureStore 세션 복원 후 재시도
      if (!hasAuthHeader && !originalConfig._retry) {
        originalConfig._retry = true;
        try {
          const [isLoginStr, username, token] = await Promise.all([
            SecureStore.getItemAsync("isLogin"),
            SecureStore.getItemAsync("username"),
            SecureStore.getItemAsync("token"),
          ]);
          const isLogin = isLoginStr === "true";
          if (isLogin && username && token) {
            // store 세션도 함께 복원
            store.dispatch(setToken({ token, username }));
            const nextHeaders =
              originalConfig.headers instanceof AxiosHeaders
                ? originalConfig.headers
                : new AxiosHeaders(originalConfig.headers);
            nextHeaders.set("Authorization", `Bearer ${token}`);
            originalConfig.headers = nextHeaders;
            return api(originalConfig);
          }
        } catch {
          // 복원 실패 시 아래에서 처리
        }
      }

      const stateToken = (store.getState() as RootState).auth.token;
      const shouldClearSession = hasAuthHeader || Boolean(stateToken);
      if (shouldClearSession) {
        // 토큰 만료/불일치로 판단될 때만: redux + SecureStore 모두 정리
        Promise.all([
          SecureStore.deleteItemAsync("isLogin"),
          SecureStore.deleteItemAsync("username"),
          SecureStore.deleteItemAsync("token"),
        ]).catch(() => {});
        store.dispatch(clearToken());
      }
    }
    return Promise.reject(error);
  }
);

export type AuthResponse = { user_id: number; token: string };
export type PhoneSendResponse = { status: number; verification_id?: string; expires_in_sec?: number };
export type PhoneVerifyResponse = { status: number; verified: boolean };
export type FindUsernameResponse = { status: number; items: string[] };
export type ResetPasswordResponse = { status: number; detail?: string | null };

const normalizePhoneDigits = (value: string) => (value || "").replace(/[^0-9]/g, "");

export type User = {
  username: string;
  name: string | null;
  phone_number: string | null;
  region: string | null;
  signup_date: string | null;
  point_balance: number;
  cash_balance: number;
  admin_acknowledged: boolean;
  referral_code: string | null;
  // community_users 신규 필드(2026-01)
  custom_industry_codes: string[];
  custom_region_codes: string[];
  popup_last_seen_at: string | null;
  last_attendance_date: string | null;
  marketing_consent: boolean;
};

export type UserResponse = {
  status: number;
  user?: User;
};

export type ReferralListItem = {
  id: number;
  referred_username: string;
  created_at: string | null;
};

export type ReferralListResponse = {
  status: number;
  items: ReferralListItem[];
};

export type ReferralRankingItem = {
  rank: number;
  nickname: string;
  referral_count: number;
};

export type ReferralRankingResponse = {
  status: number;
  items: ReferralRankingItem[];
};

export type PointLedgerItem = {
  id: number;
  reason: string;
  amount: number;
  created_at: string | null;
};

export type PointLedgerResponse = {
  status: number;
  items: PointLedgerItem[];
};

export type AttendanceStatusResponse = {
  status: number;
  claimed: boolean;
  amount?: number;
  point_balance?: number;
};

export type CashLedgerItem = {
  id: number;
  reason: string;
  amount: number;
  created_at: string | null;
};

export type CashLedgerResponse = {
  status: number;
  items: CashLedgerItem[];
};

export type MyPageSummaryResponse = {
  status: number;
  signup_date: string | null;
  user_grade?: number; // 0-아마추어 / 1-세미프로 / 2-프로 / 3-마스터 / 4-레전드
  is_owner?: boolean;
  posts: {
    type1: number;
    type3: number;
    type4: number;
  };
  point_balance?: number;
  cash_balance?: number;
  admin_acknowledged?: boolean;
  referral_code?: string | null;
};

export type Post = {
  id: number;
  author: { id: number; username: string; avatarUrl?: string };
  title: string;
  content: string;
  image_url?: string;
  created_at: string;
  contract_fee?: string;
  workplace_address?: string;
  workplace_map_url?: string;
  workplace_lat?: number;
  workplace_lng?: number;
  business_address?: string;
  business_map_url?: string;
  business_lat?: number;
  business_lng?: number;
  job_industry?: string;
  job_category?: string;
  pay_support?: boolean;
  meal_support?: boolean;
  house_support?: boolean;
  company_developer?: string;
  company_constructor?: string;
  company_trustee?: string;
  company_agency?: string;
  agency_call?: string;
  province: string,
  city: string,
  status: string,
  liked: boolean,
  highlight_color?: string;
  highlight_content?: string;
  total_use?: boolean;
  branch_use?: boolean;
  leader_use?: boolean;
  member_use?: boolean;
  total_fee?: string;
  branch_fee?: string;
  leader_fee?: string;
  member_fee?: string;
  pay_use?: boolean;
  meal_use?: boolean;
  house_use?: boolean;
  pay_sup?: string;
  meal_sup?: boolean;
  house_sup?: string;
  item1_use?: boolean;
  item1_type?: string;
  item1_sup?: string;
  item2_use?: boolean;
  item2_type?: string;
  item2_sup?: string;
  item3_use?: boolean;
  item3_type?: string;
  item3_sup?: string;
  item4_use?: boolean;
  item4_type?: string;
  item4_sup?: string;
  agent?: string;
  post_type?: number;
  card_type?: number;
};

export type LikedListResponse<T = any> = {
  items: T[];
  next_cursor?: string;
}

export const Auth = {
  logIn: async (username: string, password: string, pushToken?: string): Promise<AuthResponse> => {
    const { data } = await api.post<AuthResponse>("/community/login", {
       username,
       password,
       push_token:pushToken 
      });
    return data;
  },

  sendPhoneVerification: async (phone_number: string): Promise<PhoneSendResponse> => {
    const { data } = await api.post<PhoneSendResponse>("/community/phone/send", { phone_number: normalizePhoneDigits(phone_number) });
    return data;
  },

  verifyPhoneCode: async (verification_id: string, code: string): Promise<PhoneVerifyResponse> => {
    const { data } = await api.post<PhoneVerifyResponse>("/community/phone/verify", { verification_id, code });
    return data;
  },

  findUsernameByPhone: async (phone_number: string, phone_verification_id: string): Promise<FindUsernameResponse> => {
    const { data } = await api.post<FindUsernameResponse>("/community/account/find-username", {
      phone_number: normalizePhoneDigits(phone_number),
      phone_verification_id,
    });
    return data;
  },

  resetPasswordByPhone: async (
    username: string,
    phone_number: string,
    phone_verification_id: string,
    new_password: string,
    new_password_confirm: string,
  ): Promise<ResetPasswordResponse> => {
    const { data } = await api.post<ResetPasswordResponse>("/community/account/reset-password", {
      username,
      phone_number: normalizePhoneDigits(phone_number),
      phone_verification_id,
      new_password,
      new_password_confirm,
    });
    return data;
  },

  signUp: async (
    username: string,
    password: string,
    password_confirm: string,
    name?: string,
    phone_number?: string,
    phone_verification_id?: string,
    region?: string,
    referral_code?: string,
    marketing_consent?: boolean,
    custom_industry_codes?: string[],
    custom_region_codes?: string[],
  ) => {
    const { data } = await api.post("/community/signup", {
      username,
      password,
      password_confirm,
      name,
      phone_number: phone_number ? normalizePhoneDigits(phone_number) : undefined,
      phone_verification_id,
      region,
      referral_code: referral_code?.trim() || undefined,
      marketing_consent: !!marketing_consent,
      custom_industry_codes: custom_industry_codes ?? [],
      custom_region_codes: custom_region_codes ?? [],
    });
    return data;
  },

  logOut: async () => {
    store.dispatch(clearToken());
  },

  getUser: async (username: string): Promise<UserResponse> => {
    const { data } = await api.get(`/community/user/${encodeURIComponent(username)}`);
    return data;
  },

  updateUser: async (
    username: string,
    payload: {
      username?: string;
      password?: string;
      password_confirm?: string;
      name?: string;
      phone_number?: string;
      region?: string;
      marketing_consent?: boolean;
      custom_industry_codes?: string[];
      custom_region_codes?: string[];
    }
  ) => {
    const { data } = await api.put(`/community/user/${encodeURIComponent(username)}`, payload);
    return data;
  },

  deleteUser: async (username: string) => {
    const { data } = await api.delete(`/community/user/${encodeURIComponent(username)}`);
    return data;
  },

  getMyPageSummary: async (username: string): Promise<MyPageSummaryResponse> => {
    try {
      const { data } = await api.get(`/community/mypage/${encodeURIComponent(username)}`);
      // 응답 데이터가 없거나 형식이 맞지 않을 경우 기본값 반환
      if (!data) {
        console.warn("getMyPageSummary: empty response");
        return {
          status: 1,
          signup_date: null,
          user_grade: 0,
          is_owner: false,
          posts: { type1: 0, type3: 0, type4: 0 },
          point_balance: 0,
          cash_balance: 0,
          admin_acknowledged: false,
          referral_code: null,
        };
      }
      // 기본값 보장
      return {
        ...data,
        user_grade: data.user_grade ?? 0,
        is_owner: data.is_owner ?? false,
        point_balance: data.point_balance ?? 0,
        cash_balance: data.cash_balance ?? 0,
        admin_acknowledged: data.admin_acknowledged ?? false,
        referral_code: data.referral_code ?? null,
      };
    } catch (error: any) {
      console.error("getMyPageSummary error:", error?.response?.data || error?.message || error);
      // 에러 발생 시 기본값 반환
      return {
        status: 1,
        signup_date: null,
        user_grade: 0,
        is_owner: false,
        posts: { type1: 0, type3: 0, type4: 0 },
        point_balance: 0,
        cash_balance: 0,
        admin_acknowledged: false,
        referral_code: null,
      };
    }
  },
};

export const Referral = {
  listByReferrer: async (username: string): Promise<ReferralListResponse> => {
    const { data } = await api.get(
      `/community/referrals/by-referrer/${encodeURIComponent(username)}`
    );
    return data ?? { status: 1, items: [] };
  },

  ranking: async (): Promise<ReferralRankingResponse> => {
    const { data } = await api.get(`/community/referrals/ranking`);
    return data ?? { status: 1, items: [] };
  },
};

export const Points = {
  list: async (username: string): Promise<PointLedgerResponse> => {
    const { data } = await api.get(`/community/points/${encodeURIComponent(username)}`);
    return data ?? { status: 1, items: [] };
  },

  attendanceStatus: async (username: string): Promise<AttendanceStatusResponse> => {
    const { data } = await api.get(
      `/community/points/attendance/status/${encodeURIComponent(username)}`
    );
    return data ?? { status: 1, claimed: false };
  },

  attendanceClaim: async (username: string): Promise<AttendanceStatusResponse> => {
    const { data } = await api.post(
      `/community/points/attendance/claim/${encodeURIComponent(username)}`
    );
    return data ?? { status: 1, claimed: false };
  },
};

export const Cash = {
  list: async (username: string): Promise<CashLedgerResponse> => {
    const { data } = await api.get(`/community/cash/${encodeURIComponent(username)}`);
    return data ?? { status: 1, items: [] };
  },
};

export const Popup = {
  markSeenToday: async (): Promise<{ status: number; popup_last_seen_at?: string | null }> => {
    const { data } = await api.post("/community/popup/seen");
    return data;
  },
};

export type AppVersionCheckResponse = {
  status: number;
  platform: "android" | "ios";
  current_version?: string | null;
  latest_version: string;
  min_supported_version: string;
  force_update: boolean;
  store_url?: string | null;
  message?: string | null;
};

export const AppMeta = {
  checkVersion: async (platform: "android" | "ios", current_version: string): Promise<AppVersionCheckResponse> => {
    const { data } = await api.get<AppVersionCheckResponse>("/community/app/version", {
      params: { platform, current_version },
    });
    return data;
  },
};

// -------------------- TossPayments (SSOT) --------------------
export type TossOrderCreateResponse = {
  status: number;
  orderId: string;
  amount: number;
  orderName: string;
  customerName: string;
};

export const Orders = {
  createTossCashOrder: async (username: string, amount: number): Promise<TossOrderCreateResponse> => {
    const { data } = await api.post<TossOrderCreateResponse>("/orders/create", { username, amount });
    return data;
  },
};

export type TossConfirmResponse = {
  status: number;
  alreadyPaid?: boolean;
  orderId: string;
  amount: number;
  paymentKey?: string;
  approvedAt?: string | null;
  toss?: { method?: string; status?: string };
};

export const Payments = {
  confirmToss: async (payload: { paymentKey: string; orderId: string; amount: number }): Promise<TossConfirmResponse> => {
    const { data } = await api.post<TossConfirmResponse>("/payments/toss/confirm", payload);
    return data;
  },
};


export type StatusType = "published" | "closed";

export const Posts = {
  list: async (
    opts?: {
      username?: string;
      cursor?: string;
      status?: "published" | "closed";
      limit?: number;
      province?: string;
      city?: string;
      regions?: string; // 콤마로 구분된 복수 지역 코드
    }
  ): Promise<{ items: Post[]; next_cursor?: string }> => {
    const params: Record<string, any> = {};
    if (opts?.username) params.username = opts.username;
    if (opts?.cursor) params.cursor = opts.cursor;
    if (opts?.status) params.status = opts.status;
    params.limit = opts?.limit ?? 100; // 기본값 100
    if (opts?.province) params.province = opts.province;
    if (opts?.city) params.city = opts.city;
    if (opts?.regions) params.regions = opts.regions;
    try {
      const { data } = await api.get("/community/posts", { params });
      return data ?? { items: [], next_cursor: undefined };
    } catch (e: any) {
      // 401은 상위에서 세션 만료 처리할 수 있게 그대로 던짐
      if (e?.response?.status === 401) throw e;
      return { items: [], next_cursor: undefined };
    }
  },

  listByType: async (
    postType: number,
    opts?: {
      username?: string;
      cursor?: string;
      status?: "published" | "closed";
      limit?: number;
      province?: string;
      city?: string;
      regions?: string; // 콤마로 구분된 복수 지역 코드
    }
  ): Promise<{ items: Post[]; next_cursor?: string }> => {
    const params: Record<string, any> = {};

    if (opts?.username) params.username = opts.username;
    if (opts?.cursor) params.cursor = opts.cursor;
    if (opts?.status) params.status = opts.status;
    params.limit = opts?.limit ?? 100; // 기본값 100
    if (opts?.province) params.province = opts.province;
    if (opts?.city) params.city = opts.city;
    if (opts?.regions) params.regions = opts.regions;

    try {
      const { data } = await api.get(`/community/posts/type/${postType}`, { params });
      return data ?? { items: [], next_cursor: undefined };
    } catch (e: any) {
      // 401은 상위에서 세션 만료 처리할 수 있게 그대로 던짐
      if (e?.response?.status === 401) throw e;
      return { items: [], next_cursor: undefined };
    }
  },

  mylist: async (postType: number, username: string, params?: {
    cursor?: string;
    limit?: number;
    status?: string;
  }) => {
    try {
      const query = new URLSearchParams();

      if (params?.cursor) query.append("cursor", params.cursor);
      if (params?.limit) query.append("limit", String(params.limit));
      if (params?.status) query.append("status", params.status);

      const { data } = await api.get(
        `/community/posts/type/${postType}/my/${encodeURIComponent(username)}?${query.toString()}`
      );

      return data;
    } catch (e) {
      return { ok: false, error: (e as Error).message };
    }
  },


  get: async (id: number): Promise<Post> => {
    const { data } = await api.get(`/community/posts/${id}`);
    return data;
  },

  create: async (payload: PostInput, username: string): Promise<Post> => {
    const { data } = await api.post(`/community/posts/${encodeURIComponent(username)}`, payload);
    return data;
  },

  createByType: async (
    payload: PostInput,
    username: string,
    postType: number
  ): Promise<Post> => {
    const { data } = await api.post(
      `/community/posts/${encodeURIComponent(username)}/type/${postType}`,
      payload
    );
    return data;
  },

  update: async (id: number, patch: Partial<Post>): Promise<Post> => {
    const { data } = await api.put(`/community/posts/${id}`, patch);
    return data;
  },

  changeStatus: async (id: number, status: StatusType, token: string): Promise<Post> => {
    const { data } = await api.put(
      `/community/posts/${id}`,
      { status },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return data;
  },

  remove: async (id: number, token: string): Promise<{ ok: boolean; message: string }> => {
    const { data } = await api.delete(`/community/posts/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return data;
  },

  like: async (postId: number, username: string) => {
    try {
      const { data } = await api.post(
        `/community/posts/${postId}/like/${encodeURIComponent(username)}`
      );
      return data ?? { ok: true };
    } catch (e) {
      return { ok: false, error: (e as Error).message };
    }
  },

  unlike: async (postId: number, username: string) => {
    try {
      const { data } = await api.delete(
        `/community/posts/${postId}/like/${encodeURIComponent(username)}`
      );
      return data ?? { ok: true };
    } catch (e) {
      return { ok: false, error: (e as Error).message };
    }
  },

  listLiked: async <T = any>(opts: { username: string; cursor?: string; limit?: number }) => {
    const params: Record<string, any> = {};
    if (opts.cursor) params.cursor = opts.cursor;
    if (opts.limit) params.limit = opts.limit;

    const { data } = await api.get<LikedListResponse<T>>(
      `/community/posts/liked/${encodeURIComponent(opts.username)}`,
      { params }
    );
    return data ?? { items: [], next_cursor: undefined };
  },

  listCustom: async (opts?: { username?: string; cursor?: string; limit?: number; status?: "published" | "closed" }) => {
    const params: Record<string, any> = {};
    if (opts?.username) params.username = opts.username;
    if (opts?.cursor) params.cursor = opts.cursor;
    if (opts?.limit) params.limit = opts.limit;
    if (opts?.status) params.status = opts.status;
    try {
      const { data } = await api.get(`/community/posts/custom`, { params });
      return data ?? { items: [], next_cursor: undefined };
    } catch (e: any) {
      // 401은 상위에서 로그인 만료 처리할 수 있게 그대로 던짐
      if (e?.response?.status === 401) throw e;
      return { items: [], next_cursor: undefined };
    }
  },
};

export type Comment = {
  id: number;
  post_id: number;
  user_id: number;
  username: string;
  content: string;
  created_at: string;
  parent_id?: number | null;
  is_deleted?: boolean;
};

export const Comments = {
  list: (postId: number, cursor?: string, limit = 20) =>
    api
      .get(`/community/posts/${postId}/comments`, {
        params: { cursor, limit },
      })
      .then(
        (r) =>
          r.data as {
            items: Comment[];
            next_cursor?: string;
          },
      ),

  create: async (postId: number, username: string, content: string) => {
    try {
      const { data } = await api.post(
        `/community/posts/${postId}/comments/${encodeURIComponent(username)}`,
        { content }, // parent_id 없음 → 일반 댓글
      );
      return { ok: true, comment: data as Comment };
    } catch (e) {
      return { ok: false, error: (e as Error).message };
    }
  },

  reply: async (
    postId: number,
    parentCommentId: number,
    username: string,
    content: string,
  ) => {
    try {
      const { data } = await api.post(
        `/community/posts/${postId}/comments/${encodeURIComponent(username)}`,
        { content, parent_id: parentCommentId },
      );
      return { ok: true, comment: data as Comment };
    } catch (e) {
      return { ok: false, error: (e as Error).message };
    }
  },

  update: async (commentId: number, username: string, content: string) => {
    try {
      const { data } = await api.put(
        `/community/comments/${commentId}/${encodeURIComponent(username)}`,
        { content },
      );
      return { ok: true, comment: data as Comment };
    } catch (e) {
      return { ok: false, error: (e as Error).message };
    }
  },

  remove: async (commentId: number, username: string) => {
    try {
      await api.delete(
        `/community/comments/${commentId}/${encodeURIComponent(username)}`,
      );
      return { ok: true };
    } catch (e) {
      return { ok: false, error: (e as Error).message };
    }
  },
};

export const Notify = {
  notifyToUser: async (username: string, title: string, body: string, data: any = {}, type: string = "system") => {
    return api.post(`/notify/my/${username}`, {
      title,
      body,
      data,
      type,
    });
  },

  getUnreadNotifications: async (username: string) => {
    const { data } = await api.get(`/notify/my/${username}/unread`);
    return data;
  },

  getUnreadCount: async (username: string) => {
    const { data } = await api.get(`/notify/my/${username}/unread/count`);
    return data.unread_count;
  },

  markNotificationRead: async (notification_id: number) => {
    const { data } = await api.post(`/notify/read/${notification_id}`);
    return data;
  },
};