import { fail } from './fail.js';

const LIMIT = 10;
const WAIT = 15 * 60_000;

// Nhập sai mã 10 lần trong 15 phút thì phải chờ 15 phút. Mã lớp và mã ôn tập đếm riêng.
export function createCodeLimit() {
  const fails = new Map();
  return {
    check(user) {
      const { lockedUntil = 0 } = fails.get(user.id) ?? {};
      const minutes = Math.ceil((lockedUntil - Date.now()) / 60_000);
      if (minutes > 0) fail(429, `Bạn đã nhập sai mã ${LIMIT} lần. Bạn thử lại sau ${minutes} phút.`);
    },
    countWrong(user) {
      const times = (fails.get(user.id)?.times ?? []).filter((t) => t > Date.now() - WAIT);
      times.push(Date.now());
      fails.set(user.id, times.length < LIMIT ? { times } : { times: [], lockedUntil: Date.now() + WAIT });
    },
  };
}
