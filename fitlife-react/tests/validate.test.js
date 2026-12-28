import { describe, expect, it } from 'vitest';
import { V, validate, isoLocal } from '../src/validate.js';

describe('V.req / V.min', () => {
  it('пустое значение отклоняется', () => {
    expect(V.req('Введите имя')('')).toBe('Введите имя');
    expect(V.req('Введите имя')('Иван')).toBe('');
  });
  it('минимальная длина проверяется', () => {
    expect(V.min(6, 'Короткий пароль')('12345')).toBe('Короткий пароль');
    expect(V.min(6, 'Короткий пароль')('123456')).toBe('');
  });
});

describe('V.email', () => {
  it('принимает корректные адреса', () => {
    expect(V.email('bad')('ivan@gmail.com')).toBe('');
    expect(V.email('bad')('a.b-c@sub.domain.ru')).toBe('');
  });
  it('отклоняет некорректные', () => {
    for (const bad of ['', 'ivan', 'ivan@', 'ivan@mail', 'ivan mail.ru', '@mail.ru']) {
      expect(V.email('Некорректный e-mail')(bad)).toBe('Некорректный e-mail');
    }
  });
});

describe('V.letters', () => {
  it('принимает кириллицу, латиницу и дефис', () => {
    expect(V.letters('bad')('Иван')).toBe('');
    expect(V.letters('bad')('Petrov-Sidorov')).toBe('');
  });
  it('отклоняет цифры и короткие значения', () => {
    expect(V.letters('bad')('Иван1')).toBe('bad');
    expect(V.letters('bad')('И')).toBe('bad');
  });
});

describe('V.card (алгоритм Луна)', () => {
  it('валидная карта проходит', () => {
    expect(V.card('bad')('4242 4242 4242 4242')).toBe('');
    expect(V.card('bad')('4242424242424242')).toBe('');
  });
  it('невалидная карта отклоняется', () => {
    expect(V.card('bad')('1234567890123456')).toBe('bad');
    expect(V.card('bad')('4242')).toBe('bad');
  });
});

describe('V.holder / V.cvv', () => {
  it('владелец карты латиницей и кириллицей', () => {
    expect(V.holder('bad')('IVAN IVANOV')).toBe('');
    expect(V.holder('bad')('Иван Иванов')).toBe('');
    expect(V.holder('bad')('Ив')).toBe('bad');
  });
  it('CVV ровно три цифры', () => {
    expect(V.cvv('bad')('123')).toBe('');
    expect(V.cvv('bad')('12')).toBe('bad');
    expect(V.cvv('bad')('abc')).toBe('bad');
  });
});

describe('V.expiry', () => {
  it('будущий срок принимается', () => {
    expect(V.expiry('bad')('12/30')).toBe('');
  });
  it('прошлый срок и неверный формат отклоняются', () => {
    expect(V.expiry('bad')('01/20')).toBe('Срок действия карты истёк');
    expect(V.expiry('bad')('13/30')).toBe('bad');
    expect(V.expiry('bad')('1230')).toBe('bad');
  });
});

describe('V.range / V.futureDate', () => {
  it('лимит участников в диапазоне 1..50', () => {
    expect(V.range(1, 50, 'bad')('12')).toBe('');
    expect(V.range(1, 50, 'bad')('0')).toBe('bad');
    expect(V.range(1, 50, 'bad')('51')).toBe('bad');
  });
  it('дата не в прошлом', () => {
    const today = new Date();
    const yesterday = new Date(Date.now() - 86400000);
    expect(V.futureDate('bad')(isoLocal(today))).toBe('');
    expect(V.futureDate('bad')(isoLocal(yesterday))).toBe('bad');
  });
});

describe('validate()', () => {
  const rules = {
    email: [V.req('Введите почту'), V.email('Некорректный e-mail')],
    password: [V.req('Введите пароль'), V.min(6, 'Короткий пароль')]
  };
  it('возвращает первую ошибку каждого поля', () => {
    const errs = validate({ email: '', password: '123' }, rules);
    expect(errs.email).toBe('Введите почту');
    expect(errs.password).toBe('Короткий пароль');
  });
  it('пустой объект при валидных данных', () => {
    expect(validate({ email: 'a@b.ru', password: 'secret1' }, rules)).toEqual({});
  });
});

describe('isoLocal', () => {
  it('форматирует дату как YYYY-MM-DD', () => {
    expect(isoLocal(new Date(2026, 11, 6))).toBe('2026-12-06');
    expect(isoLocal(new Date(2027, 0, 8))).toBe('2027-01-08');
  });
});