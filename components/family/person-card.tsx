"use client";

import type { Phrases } from "@/shared/phrases/phrases";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { usePhrases } from "@/hooks/use-phrases";
import { fill } from "@/shared/phrases/fill";
import type { FamilyMember } from "@/server/family/get-family";

type PersonCardProps = {
  person: FamilyMember;
  /** The date on their newest paper, such as "12 December". */
  lastPaper: string | null;
};

export function PersonCard({ person, lastPaper }: PersonCardProps) {
  const { family, relations } = usePhrases();
  const relation = person.isMe ? family.you : describeRelation(person.relation, relations);

  return (
    <li className="flex">
      <Link href={`/people/${person.id}/medicines`} className="yn-person">
        <span className="min-w-0">
          <span className="fact block wrap-anywhere">{person.name}</span>
          {relation && <span className="body yn-muted block">{relation}</span>}
          {lastPaper && (
            <span className="body yn-muted block">
              {fill(family.lastPaper, { date: lastPaper })}
            </span>
          )}
        </span>
        {/* A phone has no room for it beside a long name. */}
        <span className="hidden flex-none text-action laptop:block">
          <Icon name="open" />
        </span>
      </Link>
    </li>
  );
}

/** The database can also hold a word such as "child", which has no phrase, so it isn't shown. */
function describeRelation(relation: string | null, relations: Phrases["relations"]) {
  return Object.entries(relations).find(([key]) => key === relation)?.[1] ?? null;
}
