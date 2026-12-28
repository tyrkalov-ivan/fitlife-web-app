export const PLANS = [
  {
    id: 'basic', name: 'Базовый', price: 39, popular: false,
    features: ['24/7 доступ в зал', 'Помощь в зоне силовых', 'Приложение FitLife', 'Бесплатные вводные занятия']
  },
  {
    id: 'unlimited', name: 'Безлимитный', price: 69, popular: true,
    features: ['Всё из тарифа Базовый', 'Неограниченные групповые', 'Приоритетная запись', 'Консультации с тренером']
  },
  {
    id: 'pro', name: 'Продвинутый', price: 119, popular: false,
    features: ['Всё из тарифа Безлимитный', '4 персональных тренировки', 'План питания', 'Реабилитация и восстановление']
  }
];
export const planById = id => PLANS.find(p => p.id === id) || null;