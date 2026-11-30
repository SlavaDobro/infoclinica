import { useState } from 'react';
import { studies } from '../data/studies';
import Explorer from './Explorer';

/** Что смотрит врач: та же сцена без цены и записи */
export default function BodyMap() {
  const [id, setId] = useState(studies[0].id);
  return <Explorer id={id} onPick={setId} heading={<h2>Что смотрит врач</h2>} />;
}
