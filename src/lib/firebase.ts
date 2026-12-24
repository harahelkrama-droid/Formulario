import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { countVotesInGame } from '../data';
import type { VotoEscolhas, VotoRecord } from '../types/voting';

export const ADMIN_EMAIL = 'harahelguilherme@gmail.com';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export function subscribeToAuth(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

export function isVerifiedAdminUser(user: User | null): boolean {
  if (!user) return false;
  return (
    user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() &&
    user.emailVerified === true
  );
}

export async function signInAdminWithGoogle(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function signOutAdmin(): Promise<void> {
  await signOut(auth);
}

function generateSafeVoteId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `voto-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function submitVoteToFirestore(
  usuarioNome: string | null,
  escolhas: VotoEscolhas
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const cleanName =
    usuarioNome && usuarioNome.trim().length > 0
      ? usuarioNome.trim().slice(0, 120)
      : null;

  const genshinCount = countVotesInGame(escolhas, 'genshin');
  const endfieldCount = countVotesInGame(escolhas, 'endfield');
  const lolCount = countVotesInGame(escolhas, 'lol');
  const totalVotos = genshinCount + endfieldCount + lolCount;

  if (totalVotos < 1 || totalVotos > 228) {
    return {
      ok: false,
      error: 'Selecione pelo menos 1 personagem antes de enviar seus votos.',
    };
  }

  const voteId = generateSafeVoteId();
  const path = `votos/${voteId}`;

  try {
    await setDoc(doc(db, 'votos', voteId), {
      usuario_nome: cleanName,
      created_at: serverTimestamp(),
      total_votos: totalVotos,
      contagem_jogos: {
        genshin: genshinCount,
        endfield: endfieldCount,
        lol: lolCount,
      },
      escolhas,
    });
    return { ok: true, id: voteId };
  } catch (error) {
    const rawMsg = error instanceof Error ? error.message : String(error);
    if (rawMsg.toLowerCase().includes('permission') || rawMsg.toLowerCase().includes('insufficient')) {
      return {
        ok: false,
        error:
          'Envio bloqueado pelo servidor. Verifique se o prazo de 02/01/2027 às 23:59:59 (Brasília) ainda está aberto e tente novamente.',
      };
    }
    try {
      handleFirestoreError(error, OperationType.CREATE, path);
    } catch {
      // Structured log already emitted
    }
    return {
      ok: false,
      error: `Erro de conexão ao salvar seu voto: ${rawMsg}`,
    };
  }
}

export async function fetchAllVotesFromFirestore(): Promise<
  { ok: true; records: VotoRecord[] } | { ok: false; error: string }
> {
  const user = auth.currentUser;
  if (!isVerifiedAdminUser(user)) {
    return {
      ok: false,
      error: `Entre com a conta Google de administrador (${ADMIN_EMAIL}) para carregar os votos online.`,
    };
  }

  const path = 'votos';
  try {
    const q = query(
      collection(db, path),
      orderBy('created_at', 'desc'),
      limit(1000)
    );
    const snapshot = await getDocs(q);
    const records: VotoRecord[] = snapshot.docs.map((docSnap) => {
      const data = docSnap.data();
      let createdAtIso: string | undefined;
      if (data.created_at instanceof Timestamp) {
        createdAtIso = data.created_at.toDate().toISOString();
      } else if (typeof data.created_at === 'string') {
        createdAtIso = data.created_at;
      }

      return {
        id: docSnap.id,
        created_at: createdAtIso,
        usuario_nome:
          typeof data.usuario_nome === 'string' && data.usuario_nome.trim()
            ? data.usuario_nome
            : null,
        escolhas: data.escolhas as VotoEscolhas,
      };
    });
    return { ok: true, records };
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.LIST, path);
    } catch {
      // Structured error logged
    }
    const msg = error instanceof Error ? error.message : String(error);
    return {
      ok: false,
      error: `Erro ao consultar os votos no Firebase: ${msg}`,
    };
  }
}

export async function deleteVoteFromFirestore(
  voteId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isVerifiedAdminUser(auth.currentUser)) {
    return {
      ok: false,
      error: 'Apenas o administrador verificado pode remover registros.',
    };
  }

  const path = `votos/${voteId}`;
  try {
    await deleteDoc(doc(db, 'votos', voteId));
    return { ok: true };
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, path);
    } catch {
      // Structured error logged
    }
    const msg = error instanceof Error ? error.message : String(error);
    return { ok: false, error: `Falha ao excluir voto: ${msg}` };
  }
}
