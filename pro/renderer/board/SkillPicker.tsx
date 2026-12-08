import type { InstalledSkill } from './useInstalledSkills'

/** The skills one agent may load. Nothing is ticked until the user ticks it. */
export function SkillPicker({
  skills,
  picked,
  onChange
}: {
  skills: readonly InstalledSkill[]
  picked: readonly string[]
  onChange: (picked: string[]) => void
}): React.JSX.Element | null {
  if (skills.length === 0) return null
  return (
    <details className="text-xs text-neutral-300">
      <summary className="cursor-pointer">
        Skills ({picked.length === 0 ? 'none' : picked.length})
      </summary>
      <ul className="mt-1 max-h-48 space-y-1 overflow-y-auto">
        {skills.map((skill) => (
          <li key={skill.name}>
            <label className="flex items-baseline gap-2">
              <input
                type="checkbox"
                checked={picked.includes(skill.name)}
                onChange={(event) =>
                  onChange(
                    event.target.checked
                      ? [...picked, skill.name]
                      : picked.filter((name) => name !== skill.name)
                  )
                }
              />
              <span>{skill.name}</span>
              <span className="text-neutral-500">{skill.description}</span>
            </label>
          </li>
        ))}
      </ul>
    </details>
  )
}
