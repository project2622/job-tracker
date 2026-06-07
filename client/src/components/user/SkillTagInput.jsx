import React, { useState, useRef } from 'react';

export default function SkillTagInput({ skills = [], onChange, placeholder = 'Add a skill...' }) {
  const [input, setInput] = useState('');
  const inputRef = useRef();

  const addSkill = (val) => {
    const trimmed = val.trim().replace(/,+$/, '').trim();
    if (trimmed && !skills.map(s => s.toLowerCase()).includes(trimmed.toLowerCase())) {
      onChange([...skills, trimmed]);
    }
    setInput('');
  };

  const removeSkill = (s) => onChange(skills.filter(x => x !== s));

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addSkill(input); }
    if (e.key === 'Backspace' && !input && skills.length) {
      onChange(skills.slice(0, -1));
    }
  };

  return (
    <div className="skill-tag-wrap" onClick={() => inputRef.current?.focus()}>
      {skills.map(s => (
        <span key={s} className="skill-tag-chip">
          {s}
          <button type="button" onClick={(e) => { e.stopPropagation(); removeSkill(s); }}>✕</button>
        </span>
      ))}
      <input
        ref={inputRef}
        className="skill-tag-input-inner"
        value={input}
        onChange={e => {
          const v = e.target.value;
          if (v.endsWith(',')) { addSkill(v); } else { setInput(v); }
        }}
        onKeyDown={handleKeyDown}
        onBlur={() => { if (input.trim()) addSkill(input); }}
        placeholder={skills.length === 0 ? placeholder : ''}
      />
    </div>
  );
}