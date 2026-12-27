// types.ts · tipi di dominio condivisi (usati da hooks, servizi UMD e componenti)

export type ToastType = 'ok' | 'err' | 'warn' | 'info';
export type ToastFn = (_msg: string, _type?: ToastType | string, _opts?: any) => void;

export interface AuthErrorLike {
  code?: string;
  message?: string;
}

export interface FirebaseUserLike {
  uid: string;
  email?: string | null;
  displayName?: string | null;
  photoURL?: string | null;
  getIdToken?: (_forceRefresh?: boolean) => Promise<string>;
}

export interface CardLink {
  url: string;
  label: string;
}

export interface CardImmagine {
  id: string;
  url: string;
  didascalia: string;
}

export interface CardAllegatoMeta {
  id?: string;
  name?: string;
  nome?: string;
  type?: string;
  size?: number;
  url?: string;
}

export interface CardFormState {
  tipo: string;
  titolo: string;
  testo: string;
  opzioni: string[];
  links: CardLink[];
  classi: string[];
  quizDomande: any[];
  quizTimer: any;
  immagini: CardImmagine[];
  copertina: string | null;
  copertinaThumb: string | null;
  allegati: CardAllegatoMeta[];
}

export interface CardDraft {
  tipo: string;
  titolo: string;
  testo: string;
  opzioni: string[];
  links: CardLink[];
  classi: string[];
  quizDomande: any[];
  quizTimer: any;
  salvata: number;
}

export interface UserRef {
  uid?: string;
  nome?: string;
  cognome?: string;
  role?: string;
  classiPerAnno?: Record<string, string>;
}

export interface AiAnalisiResult {
  testo?: string;
  data?: string;
  classe?: string;
  [key: string]: any;
}

export interface AiDomandaEntry {
  id?: string;
  domanda?: string;
  risposta?: string;
  data?: string;
  [key: string]: any;
}

export interface AiCardCacheEntry {
  analisi?: AiAnalisiResult | null;
  domande?: AiDomandaEntry[];
  [key: string]: any;
}

export interface AiCallOptions {
  system?: string;
  temperature?: number;
  max_tokens?: number;
  model?: string;
  [key: string]: any;
}

export interface AppHandlersContext {
  fbClassiSave?: (_classi: string[]) => Promise<any>;
  fbSave?: (_card: any) => Promise<any>;
  fbFavSave?: (_uid: string, _preferiti: any[]) => Promise<any>;
  db?: any;
  showToast?: ToastFn;
  cards?: any[];
  user?: any;
  isProf?: boolean;
  simulaSt?: boolean;
  annoScolastico?: string;
  classeCorrente?: string | null;
  myName?: (_u: any) => string;
  myLikes?: { current: Set<string> };
  onOptimistic?: (_id: any, _patch: any, _fields: string[]) => void;
  [_key: string]: any;
}
