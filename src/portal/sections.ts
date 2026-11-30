/** Разделы кабинета: те же, что в демо-портале */
export interface Section {
  id: string;
  title: string;
  icon: string;
  /** показывать на главной в блоке «О вас» */
  home: boolean;
}

export const sections: Section[] = [
  { id: 'records', title: 'Мои записи', icon: 'records', home: true },
  { id: 'home-calls', title: 'Вызовы на дом', icon: 'home', home: true },
  { id: 'history', title: 'История болезни', icon: 'history', home: true },
  { id: 'payments', title: 'Платежи', icon: 'payments', home: true },
  { id: 'dispans', title: 'Диспансерный учёт', icon: 'dispans', home: true },
  { id: 'bonuses', title: 'Бонусы', icon: 'bonuses', home: true },
  { id: 'referrals', title: 'Направления', icon: 'referrals', home: true },
  { id: 'prescriptions', title: 'Назначения', icon: 'prescriptions', home: true },
  { id: 'reports', title: 'Отчёты', icon: 'reports', home: true },
  { id: 'benefits', title: 'Рецепты и льготы', icon: 'benefits', home: true },
  { id: 'surveys', title: 'Анкетирование', icon: 'surveys', home: true },
  { id: 'documents', title: 'Документы', icon: 'documents', home: true },
  { id: 'plans', title: 'Прикрепления', icon: 'plans', home: true },
  { id: 'notices', title: 'Уведомления', icon: 'notices', home: true },
  { id: 'vaccines', title: 'Вакцинация', icon: 'vaccines', home: false },
  { id: 'monitoring', title: 'Самоконтроль', icon: 'monitoring', home: false },
  { id: 'favorites', title: 'Мои врачи', icon: 'favorites', home: false },
  { id: 'profile', title: 'Профиль', icon: 'profile', home: false },
];
