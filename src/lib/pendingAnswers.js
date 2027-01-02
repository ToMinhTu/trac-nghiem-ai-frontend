import { api } from '../api.js';

// Đáp án chưa gửi được, giữ trên máy này để tải lại trang vẫn còn.
// Mỗi lượt làm là một danh sách [{ questionId, selected, isFlagged, isChosen }], câu đổi sau cùng đứng cuối.
// isChosen: đã đổi đáp án, không chỉ đổi dấu xem lại.
const keyOf = (attemptId) => `dap-an-chua-gui-${attemptId}`;
// Dùng khi trình duyệt chặn lưu, chỉ còn đến khi đóng trang
const memory = new Map();

export function getPending(attemptId) {
  if (memory.has(attemptId)) return memory.get(attemptId);
  try {
    return JSON.parse(localStorage.getItem(keyOf(attemptId))) ?? [];
  } catch {
    return [];
  }
}

function setPending(attemptId, list) {
  try {
    if (list.length) localStorage.setItem(keyOf(attemptId), JSON.stringify(list));
    else localStorage.removeItem(keyOf(attemptId));
    memory.delete(attemptId);
  } catch {
    memory.set(attemptId, list);
  }
}

export function keepPending(attemptId, answer) {
  const list = getPending(attemptId);
  const old = list.find((x) => x.questionId === answer.questionId);
  const rest = list.filter((x) => x !== old);
  setPending(attemptId, [...rest, { ...answer, isChosen: answer.isChosen || Boolean(old?.isChosen) }]);
}

// Đã gửi xong thì bỏ khỏi danh sách, trừ khi trong lúc gửi sinh viên lại đổi câu đó
function dropPending(attemptId, sent) {
  setPending(attemptId, getPending(attemptId).filter((x) => JSON.stringify(x) !== JSON.stringify(sent)));
}

// Gửi lần lượt từng câu cho đến hết. onSent nhận số giây còn lại.
export async function sendPending(attemptId, onSent) {
  for (let [answer] = getPending(attemptId); answer; [answer] = getPending(attemptId)) {
    const { questionId, selected, isFlagged } = answer;
    // Đáp án không có mã câu (lưu từ bản cũ) không bao giờ gửi được, bỏ đi để không chặn các câu sau
    if (!questionId) {
      dropPending(attemptId, answer);
      continue;
    }
    const body = { versionQuestionId: questionId, selected, isFlagged };
    const { remainingSeconds } = await api(`/attempts/${attemptId}/answers`, { method: 'PUT', body });
    dropPending(attemptId, answer);
    onSent?.(remainingSeconds);
  }
}

// Lượt đã kết thúc mà còn đáp án trên máy thì gửi bù một lần.
// Trả về { count, message } khi máy chủ không nhận, message là lý do.
async function sendLate(attemptId) {
  const answers = getPending(attemptId).filter((x) => x.isChosen);
  let refused = null;
  if (answers.length) {
    const body = { answers: answers.map(({ questionId, selected }) => ({ versionQuestionId: questionId, selected })) };
    try {
      await api(`/attempts/${attemptId}/late-answers`, { method: 'POST', body });
    } catch (err) {
      if (!isRefused(err)) throw err;
      refused = { count: answers.length, message: err.message };
    }
  }
  setPending(attemptId, []);
  return refused;
}
// Máy chủ có trả lời là lượt đã kết thúc hoặc hết hạn gửi, không phải lỗi mạng hay lỗi máy chủ
const isRefused = (err) => err.status === 409;

async function load(attemptId) {
  let refused = null;
  try {
    await sendPending(attemptId);
  } catch (err) {
    if (!isRefused(err)) throw err;
    refused = await sendLate(attemptId);
  }
  return { attempt: await api(`/attempts/${attemptId}`), refused };
}

// Mở một lượt làm. Phải gửi đáp án còn trên máy trước rồi mới tải bài:
// tải xong mà thấy đáp án đúng thì máy chủ không nhận gửi bù nữa.
// Gọi hai lần cùng lúc thì dùng chung một lần gửi.
const loading = new Map();
export function openAttempt(attemptId) {
  if (!loading.has(attemptId)) loading.set(attemptId, load(attemptId).finally(() => loading.delete(attemptId)));
  return loading.get(attemptId);
}
