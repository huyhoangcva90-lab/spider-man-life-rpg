import { vietnamDay } from '../../core/GameDay.mjs';
import { isQuestSample } from '../../../life-reset/personal/quest-flow.mjs';
import { closedAbstinence } from './LifeEvidenceV6.mjs';

export const LIFE_SOURCE_KINDS = Object.freeze({
  quests: 'Quest', tasks: 'Task · Master Calendar', habits: 'Habit hôm nay', habitPlans: 'Habit Planner'
});
const clean = id => String(id || '').replace(/^notion_/, '').replaceAll('-', '').toLowerCase();
const finite = value => typeof value === 'number' && Number.isFinite(value) ? value : null;
const terminal = record => record.done === true || record.status === 'Complete';

// Observations only. No local completion marks, pending writes, reward calls or timers.
export function lifeObjectives(store, kind = 'quests', day = vietnamDay()) {
  if (!Object.hasOwn(LIFE_SOURCE_KINDS, kind)) return [];
  return (store.data[kind] || []).filter(record => record && !record.archived && !isQuestSample(record)).map(record => {
    const id = String(record.id || ''), title = record.title || record.name || 'Chưa có tên';
    const pageId = clean(record.rawId || id);
    let status = 'Idle', done = null, statusText = record.status || 'Chưa rõ trạng thái';
    let currentAmount = null, targetAmount = null, progressUnit = '', detail = '';
    let checks = [], reward = 'Phần thưởng theo luồng hiện có; hoạt cảnh không cấp thưởng.';
    if (kind === 'quests') {
      done = terminal(record); status = done ? 'Complete' : record.status;
      currentAmount = finite(record.currentAmount); targetAmount = finite(record.targetAmount);
      progressUnit = record.progressUnit || '';
      checks = Object.entries(record.objectiveChecks || {}).filter(([,value]) => typeof value === 'boolean');
      reward = `Thưởng dự kiến: ${record.xp || 0} XP · ${record.gold || 0} Gold${record.rewardState ? ` · ${record.rewardState}` : ''}`;
      detail = record.description || '';
    } else if (kind === 'tasks') {
      done = terminal(record) || /^(done|completed|complete)$/i.test(record.status || '') ? true
        : record.done === false ? false : null;
      status = done === true ? 'Complete' : ['Failed', 'Expired'].includes(record.status) ? record.status
        : /^(active|in progress|doing|đang làm)$/i.test(record.status || '') ? 'Active' : 'Idle';
      statusText = done === true ? 'Đã hoàn thành trong Notion' : record.status || (done === false ? 'Chưa hoàn thành' : 'Chưa rõ trạng thái');
      detail = record.date ? `Lịch: ${record.date}` : 'Task từ Master Calendar. Cập nhật qua màn Task hoặc Notion.';
    } else if (kind === 'habits') {
      const days = store.data.remoteHabitHistory?.[pageId];
      // Today checkbox and streak are not dated Daily evidence. A previous day's
      // empty snapshot cannot establish that today's habit is unchecked.
      const stamp = store.data.habitHistorySyncedAt;
      const date = stamp ? new Date(stamp) : null;
      const sameDay = date && Number.isFinite(+date) && vietnamDay(date) === day;
      const badHabit = record.category === 'Bad Habit';
      done = badHabit ? closedAbstinence(days, store.data.remoteAbstinenceHistory?.[pageId], day) || null
        : Array.isArray(days) && days.includes(day) ? true : Array.isArray(days) && sameDay ? false : null;
      status = done === true ? 'Complete' : done === false ? 'Active' : 'Idle';
      statusText = done === true ? `Đã ghi Daily · ${day}` : done === false ? `Chưa ghi Daily · ${day}` : `Chưa xác minh Daily · ${day}`;
      detail = badHabit ? 'Ngày kiềm chế cần xác nhận riêng trong Notion sau khi ngày kết thúc.'
        : `Check-in ngày ${day}, đối chiếu nhật ký Habit trong Notion.`;
      checks = [['habit', done]];
    } else {
      currentAmount = finite(record.completed); targetAmount = finite(record.target);
      progressUnit = 'lần'; statusText = 'Tiến độ theo công thức Notion';
      // Planner has numeric formulas, not a completion status. Even 100% is not
      // a completed Quest or an instruction to claim anything.
      detail = [record.start && `Từ ${record.start}`, record.end && `đến ${record.end}`].filter(Boolean).join(' · ');
      detail = `${detail ? `${detail}. ` : ''}Đủ chỉ tiêu không tự xác nhận hoàn thành Quest.`;
    }
    return {
      id, kind, title, statusText, detail, reward, checks,
      currentAmount, targetAmount, progressUnit,
      pageId: /^[a-f0-9]{32}$/.test(pageId) ? pageId : null,
      presentation: { id: `${kind}:${id}${kind === 'habits' ? `:${day}` : ''}`, status, done: done === true },
      record
    };
  });
}

export function lifeSourceLive(store, kind) {
  const reads = store.readable || store.writable;
  return Boolean(store.connected && !store.loading && reads?.has(kind === 'tasks' ? 'masterCalendar' : kind)
    && (kind !== 'habits' || (store.readable ? reads.has('habitHistory') : reads.has('habits'))));
}

export function lifeGuidance(objective, { sourceLive = false, focusRunning = false } = {}) {
  if (!objective) return 'Chọn việc thực tế bạn đang làm. Hoạt cảnh chỉ theo dõi, không xác nhận thay bạn.';
  const prefix = sourceLive ? '' : 'Đang xem bản lưu; đồng bộ để kiểm tra thay đổi mới. ';
  if (objective.presentation.done) return prefix + (objective.kind === 'habits'
    ? 'Daily đã có Habit hôm nay. Bạn có thể chọn việc tiếp theo; hoạt cảnh không cộng thêm điểm.'
    : `${LIFE_SOURCE_KINDS[objective.kind]} đã ghi nhận hoàn thành. Kiểm tra phần thưởng qua luồng hiện có.`);
  if (['Failed','Expired'].includes(objective.presentation.status)) return prefix + 'Mục tiêu cần xem lại. Mở nguồn để kiểm tra yêu cầu và thời hạn.';
  if (objective.kind === 'habitPlans') return prefix + 'Đây là số lần theo công thức của kế hoạch. Tiếp tục Habit liên kết; tiến độ này không tự hoàn thành Quest.';
  if (objective.kind === 'habits' && objective.presentation.status === 'Idle') return prefix + 'Chưa có lịch sử Daily đủ mới để xác minh Habit hôm nay. Mở Habit hoặc đồng bộ để kiểm tra.';
  if (objective.presentation.status !== 'Active') return prefix + 'Mục tiêu chưa ở trạng thái đang làm. Kiểm tra chi tiết trong nguồn.';
  if (focusRunning) return prefix + 'Bạn đang Focus. Tiếp tục việc ngoài đời; mình chỉ cập nhật khi dữ liệu thực tế thay đổi.';
  return prefix + 'Tiếp tục mục tiêu ngoài đời. Mở nguồn để ghi kết quả, rồi đồng bộ hoạt cảnh.';
}
