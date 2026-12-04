/**
 * Rules of the public directory of courses and collections (RFC 0032).
 * Everything is derived from the structure read from the API; no community or
 * collection is recognized by its name.
 */

/** Collection metadata field holding one of COLLECTION_LEVELS. */
export const COLLECTION_LEVEL_FIELD = 'local.collection.level';

/** Stored values, in display order. Labels: `repository.directory.level.*`. */
export const COLLECTION_LEVELS: readonly string[] = [
  'graduacao',
  'graduacao-ead',
  'mestrado',
  'doutorado',
  'especializacao',
];

export interface DirectoryCollection {
  id: string;
  name: string;
  level?: string;
  entityType?: string;
  /** Archived items, or null when the backend does not publish counts. */
  works: number | null;
}

export interface DirectoryCommunity {
  id: string;
  name: string;
  communities: DirectoryCommunity[];
  collections: DirectoryCollection[];
}

export interface DirectoryGroup {
  id: string;
  /** Level value, or 'other' / 'all' for collections without a known level. */
  level?: string;
  /** Set when the group is a subcommunity, which has its own page and name. */
  community?: { id: string; name: string };
  collections: DirectoryCollection[];
}

export interface DirectorySection {
  id: string;
  name: string;
  /** Name of the omitted grouping community, only when there are several. */
  parent?: string;
  groups: DirectoryGroup[];
}

export interface DirectoryTotals {
  collections: number;
  works: number | null;
}

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, 'pt-BR');

/**
 * Person collections hold authority records, not works. A community left with
 * nothing else disappears; one that was already empty stays visible.
 */
function withoutPeople(community: DirectoryCommunity): DirectoryCommunity | null {
  const wasEmpty = !community.collections.length && !community.communities.length;
  const collections = community.collections.filter(({ entityType }) => entityType !== 'Person').sort(byName);
  const communities = withoutPeopleIn(community.communities);
  return wasEmpty || collections.length || communities.length ? { ...community, collections, communities } : null;
}

function withoutPeopleIn(communities: DirectoryCommunity[]): DirectoryCommunity[] {
  return communities.map(withoutPeople).filter((community) => community !== null).sort(byName);
}

/** Subcommunities at any depth, one group each, named by their path. */
function communityGroups(communities: DirectoryCommunity[], path: string[] = []): DirectoryGroup[] {
  return communities.flatMap((community) => {
    const names = [...path, community.name];
    const group = { id: community.id, community: { id: community.id, name: names.join(' › ') }, collections: community.collections };
    const isOnlyContainer = !community.collections.length && community.communities.length;
    return [...(isOnlyContainer ? [] : [group]), ...communityGroups(community.communities, names)];
  });
}

function toSection(community: DirectoryCommunity, parent?: string): DirectorySection {
  const levels = COLLECTION_LEVELS
    .map((level) => ({
      id: `${community.id}-${level}`,
      level,
      collections: community.collections.filter((collection) => collection.level === level),
    }))
    .filter((group) => group.collections.length);
  const subcommunities = communityGroups(community.communities);
  const unclassified = community.collections.filter(({ level }) => !level || !COLLECTION_LEVELS.includes(level));
  const groups: DirectoryGroup[] = [...levels, ...subcommunities];
  if (unclassified.length) {
    groups.push({ id: `${community.id}-other`, level: groups.length ? 'other' : 'all', collections: unclassified });
  }
  return { id: community.id, name: community.name, parent, groups };
}

/**
 * A top community with only subcommunities is a grouping level: each child
 * becomes a section. Any other top community is a section itself.
 */
export function buildDirectory(top: DirectoryCommunity[]): DirectorySection[] {
  const communities = withoutPeopleIn(top);
  const isGrouping = (community: DirectoryCommunity) => !community.collections.length && community.communities.length > 0;
  const showParent = communities.filter(isGrouping).length > 1;
  return communities.flatMap((community) => isGrouping(community)
    ? community.communities.map((child) => toSection(child, showParent ? community.name : undefined))
    : [toSection(community)]);
}

const normalize = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/**
 * Sections matching the chosen unit and the typed text. The text is compared
 * without accents to collection, group and section names.
 */
export function filterDirectory(
  sections: DirectorySection[],
  text: string,
  sectionId: string | null,
  groupLabel: (group: DirectoryGroup) => string,
): DirectorySection[] {
  const term = normalize(text);
  const matches = (name: string) => normalize(name).includes(term);
  const chosen = sections.filter(({ id }) => !sectionId || id === sectionId);
  if (!term) {
    return chosen;
  }
  return chosen
    .map((section) => matches(section.name) ? section : {
      ...section,
      groups: section.groups
        .map((group) => matches(groupLabel(group)) ? group : {
          ...group,
          collections: group.collections.filter(({ name }) => matches(name)),
        })
        .filter((group) => group.collections.length),
    })
    .filter((section) => section.groups.length || matches(section.name));
}

/** Works are only added up when every collection has a count. */
export function directoryTotals(sections: DirectorySection[]): DirectoryTotals {
  const collections = sections.flatMap(({ groups }) => groups.flatMap((group) => group.collections));
  return {
    collections: collections.length,
    works: collections.length && collections.every(({ works }) => works !== null)
      ? collections.reduce((total, { works }) => total + (works ?? 0), 0)
      : null,
  };
}
