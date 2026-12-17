(() => {
  const storage = sessionStorage;
  const key = name => `haesol-detail:${name}`;
  const venues = {
    culture: '솔마루문화센터 다목적실',
    sports: '해솔생활체육관 다목적 체육실',
    meeting: '한빛 주민공유 회의실',
    'course-digital': '주민 디지털 배움터 기초반 · 2층 배움실',
    'course-watercolor': '생활 수채화 첫걸음 · 2층 다목적실',
  };
  const courseSlots = {
    'course-digital': {date:'2027-01-16', time:'10:00~11:00', remaining:5},
    'course-watercolor': {date:'2027-01-23', time:'13:00~14:00', remaining:3},
  };
  const offices = {생활환경:'자원순환과', 문화시설:'문화시설과', '교통·주차':'교통행정과', 기타:'민원여권과'};
  let sequence = 0;

  function read(name) {
    try { return JSON.parse(storage.getItem(key(name))); }
    catch { return null; }
  }

  function save(name, value) {
    storage.setItem(key(name), JSON.stringify(value));
  }

  function availability(venue, day) {
    if (Object.hasOwn(courseSlots,venue)) {
      const course = courseSlots[venue];
      if (course.date !== day) return [];
      const slotId = `${venue}:${day}:0`;
      return [{slotId, time:course.time, remaining:read('closedSlot') === slotId ? 0 : course.remaining}];
    }
    const capacities = day === '2027-01-16' ? [4, 0, 2] : [0, 3, 1];
    return ['10:00~11:00', '13:00~14:00', '15:00~16:00'].map((time, index) => ({
      slotId: `${venue}:${day}:${index}`,
      time,
      remaining: read('closedSlot') === `${venue}:${day}:${index}` ? 0 : capacities[index],
    }));
  }

  async function commit(task, payload, scenario) {
    if (!read(`identity:${task}`) || scenario === 'session') {
      storage.removeItem(key(`identity:${task}`));
      return { state: 'session' };
    }
    const previous = read(`request:${payload.requestId}`);
    if (previous) return previous;
    if (scenario === 'temporary') return { state: 'temporary' };
    if (task === 'booking') {
      if (scenario === 'conflict') save('closedSlot', payload.slotId);
      const slot = availability(payload.venue, payload.date).find(item => item.slotId === payload.slotId);
      if (!slot?.remaining) return { state: 'conflict' };
    }
    sequence = (read('sequence') || 0) + 1;
    save('sequence', sequence);
    const number = `${task === 'booking' ? 'HS-R' : 'HS-C'}-${String(sequence).padStart(4, '0')}`;
    const values = task === 'booking'
      ? { number, venue: venues[payload.venue], when: `${payload.date} ${payload.time}`,
          isCourse: Object.hasOwn(courseSlots,payload.venue) }
      : { number, subject: payload.subject, office: offices[payload.category] };
    const receipt = { state: 'accepted', ...values };
    save(`request:${payload.requestId}`, receipt);
    save(`receipt:${task}`, receipt);
    storage.removeItem(key(`draft:${task}`));
    return receipt;
  }

  window.haesolMock = {
    venues, courseSlots, read, save, availability,
    authenticate: (task, method) => save(`identity:${task}`, { method }),
    reserve: (selection, scenario) => commit('booking', selection, scenario),
    submitCivil: (draft, scenario) => commit('civil', draft, scenario),
  };
})();
