// types.ts · tipi di dominio condivisi (usati da hooks e componenti)

export interface CardLink {
  url: string;
  label: string;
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
