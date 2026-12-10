const labels = { name: 'Tên thói quen', description: 'Mô tả', outcome: 'Kết quả mong muốn', type: 'Loại thói quen', timeBlock: 'Khung giờ', color: 'Màu nhận diện', priority: 'Ưu tiên', status: 'Trạng thái' };
const optionLabels = { 'Good Habit': 'Thói quen tốt', 'Bad Habit': 'Thói quen cần giảm', 'Early morning': 'Sáng sớm', 'Before work': 'Trước giờ làm', 'Before lunch': 'Trước bữa trưa', Afternoon: 'Buổi chiều', Evening: 'Buổi tối', Night: 'Ban đêm', Allday: 'Cả ngày', 'Want to form': 'Muốn xây dựng', 'In Progress': 'Đang thực hiện', Pause: 'Tạm dừng', Harder: 'Tăng thử thách', Formed: 'Đã hình thành', Critical: 'Rất quan trọng', High: 'Cao', Medium: 'Vừa', Low: 'Thấp', Minimal: 'Tối thiểu', Blue: 'Xanh dương', Green: 'Xanh lá', Red: 'Đỏ', Orange: 'Cam', Yellow: 'Vàng', Purple: 'Tím', Pink: 'Hồng', Gray: 'Xám', Brown: 'Nâu', Default: 'Mặc định' };
const node = (tag, props = {}, text) => { const el = document.createElement(tag); Object.assign(el, props); if (text !== undefined) el.textContent = text; return el; };

export class HabitEditor {
  constructor({ dialog, store }) { this.dialog = dialog; this.store = store; this.busy = false; this.session = 0; }

  async request(url, body) {
    const response = await this.store.fetcher(url, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : undefined);
    const payload = await response.json();
    if (!response.ok || !payload.ok) throw Object.assign(new Error(payload.error || 'Chưa xác nhận được kết nối Notion.'), { partial: payload.partial, status: response.status });
    return payload.data;
  }

  async open(habit, trigger) {
    if (this.busy) return;
    this.habit = habit; this.trigger = trigger;
    const session = ++this.session;
    this.dialog.classList.add('habit-editor');
    this.dialog.setAttribute('aria-labelledby', 'habit-editor-title');
    this.dialog.replaceChildren(node('h2', { id: 'habit-editor-title' }, 'Chỉnh sửa thói quen'), node('p', { role: 'status' }, 'Đang đọc thông tin mới nhất…'));
    this.dialog.append(node('button', { type: 'button', onclick: () => this.dialog.close() }, 'Đóng'));
    if (!this.dialog.open) this.dialog.showModal();
    try {
      const data = await this.request('/api/habit-editor?habitId=' + encodeURIComponent(habit.rawId || habit.id));
      if (session !== this.session || !this.dialog.open) return;
      this.data = data; this.draw();
    } catch (error) {
      if (session !== this.session || !this.dialog.open) return;
      this.dialog.querySelector('[role=status]').textContent = error.message;
      this.dialog.append(node('button', { type: 'button', onclick: () => this.open(habit, trigger) }, 'Thử đọc lại'));
    }
  }

  draw() {
    const dialog = this.dialog, data = this.data;
    const form = node('form', { className: 'habit-edit-form' });
    const head = node('div', { className: 'habit-edit-heading' });
    head.append(node('p', { className: 'habit-edit-eyebrow' }, 'SPIDER / HABIT'), node('h2', { id: 'habit-editor-title' }, 'Chỉnh sửa thói quen'));
    const close = node('button', { type: 'button', className: 'habit-edit-close' }, '×');
    close.setAttribute('aria-label', 'Đóng trình sửa Habit'); close.onclick = () => dialog.close();
    head.append(close); form.append(head);
    const preview = node('div', { className: 'habit-edit-preview' });
    preview.append(node('span', {}, 'THÓI QUEN CỦA BẠN'), node('strong', {}, data.values.name));
    form.append(preview);
    const grid = node('div', { className: 'habit-edit-grid' });
    for (const key of data.available) {
      const label = node('label', { className: 'habit-edit-field' });
      const labelId = 'habit-edit-label-' + key;
      label.append(node('span', { id: labelId }, labels[key]));
      let input;
      if (data.options[key]) {
        input = node('select', { name: key });
        input.append(node('option', { value: '' }, 'Chưa chọn'));
        for (const value of data.options[key]) input.append(node('option', { value }, optionLabels[value] || value));
        if (data.values[key] && !data.options[key].includes(data.values[key])) input.append(node('option', { value: data.values[key] }, data.values[key]));
      } else {
        input = node(key === 'name' ? 'input' : 'textarea', { name: key, maxLength: key === 'name' ? 200 : 2000 });
        if (key !== 'name') { input.rows = 3; label.classList.add('habit-edit-wide'); }
        else { input.required = true; label.classList.add('habit-edit-wide'); input.oninput = () => { preview.querySelector('strong').textContent = input.value || data.values.name; }; }
      }
      input.setAttribute('aria-labelledby', labelId);
      input.value = data.values[key] || ''; label.append(input); grid.append(label);
    }
    form.append(grid);
    const message = node('p', { className: 'habit-edit-message' }, 'Lưu để cập nhật thói quen trên mọi thiết bị.');
    message.setAttribute('role', 'status'); message.setAttribute('aria-live', 'polite');
    const actions = node('div', { className: 'habit-edit-actions' });
    const reload = node('button', { type: 'button', className: 'habit-edit-reload', hidden: true }, 'Đọc lại từ Notion');
    reload.onclick = () => { if (confirm('Đọc lại sẽ thay phần đang sửa bằng dữ liệu Notion hiện tại. Tiếp tục?')) this.open(this.habit, this.trigger); };
    const cancel = node('button', { type: 'button', className: 'habit-edit-cancel', onclick: () => dialog.close() }, 'Hủy');
    const save = node('button', { type: 'submit', className: 'habit-edit-save' }, 'Lưu thay đổi');
    actions.append(cancel, save); form.append(message, reload, actions);
    dialog.replaceChildren(form);
    dialog.oncancel = event => { if (this.busy) event.preventDefault(); };
    dialog.onclose = () => this.trigger?.isConnected && this.trigger.focus();
    form.onsubmit = async event => {
      event.preventDefault(); if (this.busy) return;
      const values = Object.fromEntries(new FormData(form)); values.name = values.name?.trim();
      if (!values.name) { form.elements.name.focus(); return; }
      const changes = Object.fromEntries(Object.entries(values).filter(([key, value]) => data.values[key] !== value));
      if (!Object.keys(changes).length) { message.textContent = 'Không có thay đổi cần lưu.'; return; }
      this.busy = true; this.store.revision++;
      const key = 'habit:' + String(this.habit.rawId || this.habit.id).replace(/^notion_/, '').replaceAll('-', '');
      this.store.busy.add(key);
      const controls = [...form.querySelectorAll('input, textarea, select, button')];
      controls.forEach(el => el.disabled = true); dialog.setAttribute('aria-busy', 'true');
      message.textContent = 'Đang lưu và xác nhận thay đổi…';
      try {
        const confirmed = await this.request('/api/habit-editor', { habitId: data.habitId, expectedEditedAt: data.editedAt, changes });
        Object.assign(this.habit, { name: confirmed.values.name, title: confirmed.values.name, editedAt: confirmed.editedAt,
          description: confirmed.values.description, outcome: confirmed.values.outcome, category: confirmed.values.type,
          timeBlock: confirmed.values.timeBlock, color: confirmed.values.color, status: confirmed.values.status, priority: confirmed.values.priority });
        this.store.persist(); this.store.onSaved({ kind: 'habits', id: data.habitId });
        this.store.status = 'Đã lưu thông tin Habit vào Notion.';
        this.store.busy.delete(key); this.store.notify();
        dialog.close(); await this.store.refresh();
      } catch (error) {
        message.textContent = error.partial ? 'Chưa xác nhận được kết quả. Giữ nội dung này và bấm Lưu lại để đối chiếu, hoặc đọc lại từ Notion.' : error.message;
        reload.hidden = false; message.classList.add('has-error');
      } finally {
        this.busy = false; this.store.busy.delete(key); this.store.notify();
        controls.forEach(el => el.disabled = false); dialog.removeAttribute('aria-busy');
      }
    };
    form.elements.name?.focus();
  }
}
