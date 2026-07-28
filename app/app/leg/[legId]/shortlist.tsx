import { useMemo, useState } from 'react';
import { ScrollView, View, Text, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DEMO_PLACES } from '../../../src/demoData';
import { placesFromCatalog } from '../../../src/placeCatalog';
import { useStore } from '../../../src/store';
import { colors, fonts, spacing, type } from '../../../src/theme';
import type { Place } from '../../../src/types';

type Vote = 'want' | 'maybe' | 'skip';
type Filter = 'all' | 'planned' | 'winners' | 'needsVote';
type PlanningStatus = 'planned' | 'winner' | 'backup' | 'excluded';

type ShortlistPlace = {
  id: string;
  name: string;
  area: string;
  category: string;
  note: string;
  timing: string;
  votes: Record<Vote, number>;
  voters: { name: string; vote: Vote }[];
};

type PlaceWithVotes = ShortlistPlace & {
  effectiveVotes: Record<Vote, number>;
  userVote?: Vote;
  planningStatus: PlanningStatus;
};

const USER_NAME = 'Sid';

const SHORTLIST_SEEDS: ShortlistPlace[] = [
  {
    id: 'miradouro-graca',
    name: 'Miradouro da Graca',
    area: 'Graca',
    category: 'Viewpoint',
    note: 'Best overlap for a gentle first morning and city orientation.',
    timing: 'Sunrise or golden hour',
    votes: { want: 3, maybe: 1, skip: 0 },
    voters: [
      { name: 'Sid', vote: 'want' },
      { name: 'Maya', vote: 'want' },
      { name: 'Ari', vote: 'maybe' },
      { name: 'Noor', vote: 'want' },
    ],
  },
  {
    id: 'manteigaria',
    name: 'Manteigaria',
    area: 'Baixa',
    category: 'Bakery',
    note: 'Low-effort pastry stop near the route everyone already liked.',
    timing: 'Morning',
    votes: { want: 4, maybe: 0, skip: 0 },
    voters: [
      { name: 'Sid', vote: 'want' },
      { name: 'Maya', vote: 'want' },
      { name: 'Ari', vote: 'want' },
      { name: 'Noor', vote: 'want' },
    ],
  },
  {
    id: 'time-out-market',
    name: 'Time Out Market',
    area: 'Cais do Sodre',
    category: 'Food hall',
    note: 'Easy group dinner, but it may feel busy after a full walking day.',
    timing: 'Evening',
    votes: { want: 1, maybe: 2, skip: 1 },
    voters: [
      { name: 'Sid', vote: 'maybe' },
      { name: 'Maya', vote: 'want' },
      { name: 'Ari', vote: 'skip' },
      { name: 'Noor', vote: 'maybe' },
    ],
  },
  {
    id: 'sintra-day-trip',
    name: 'Sintra day trip',
    area: 'Sintra',
    category: 'Day trip',
    note: 'Worth it if the group wants one full, active day outside Lisbon.',
    timing: 'Full day',
    votes: { want: 2, maybe: 1, skip: 1 },
    voters: [
      { name: 'Sid', vote: 'want' },
      { name: 'Maya', vote: 'maybe' },
      { name: 'Ari', vote: 'want' },
      { name: 'Noor', vote: 'skip' },
    ],
  },
];

const COMPANIONS = [
  { name: 'Sid', status: 'You', active: true },
  { name: 'Maya', status: 'Done', active: true },
  { name: 'Ari', status: '2 left', active: false },
  { name: 'Noor', status: 'Done', active: true },
];

const VOTE_META: Record<Vote, { label: string; icon: keyof typeof Ionicons.glyphMap; color: string; bg: string }> = {
  want: { label: 'Want', icon: 'heart', color: colors.voteWant, bg: colors.greenSoft },
  maybe: { label: 'Maybe', icon: 'ellipse', color: colors.voteNeutral, bg: colors.surfaceAlt },
  skip: { label: 'Skip', icon: 'close', color: colors.voteSkip, bg: colors.redSoft },
};

const CATEGORY_LABELS: Record<string, string> = {
  food: 'Food',
  culture: 'Culture',
  nature: 'Nature',
  nightlife: 'Nightlife',
  shopping: 'Shopping',
  daytrip: 'Day trip',
  hotel: 'Hotel',
};

export default function SharedShortlistScreen() {
  const { legId } = useLocalSearchParams<{ legId: string }>();
  const router = useRouter();
  const trip = useStore(s => s.trip);
  const setPlaceDecision = useStore(s => s.setPlaceDecision);
  const storedLeg = trip?.legs.find(leg => leg.id === legId);
  const placeCatalog = useStore(s => legId ? s.placesByLeg[legId] : undefined);
  const catalogPlaces = useMemo(
    () => trip ? placesFromCatalog(placeCatalog) : DEMO_PLACES,
    [placeCatalog, trip],
  );
  const destination = storedLeg?.destination ?? (trip ? 'Trip' : 'Lisbon');
  const [filter, setFilter] = useState<Filter>('all');
  const [yourVotes, setYourVotes] = useState<Record<string, Vote>>(
    trip ? {} : { 'miradouro-graca': 'want', manteigaria: 'want' },
  );

  const shortlistPlaces = useMemo(() => {
    if (!trip) return SHORTLIST_SEEDS;
    if (!storedLeg) return [];
    return storedLeg.shortlistIds
      .map((placeId, index) => resolveShortlistPlace(placeId, index, catalogPlaces))
      .filter((place): place is ShortlistPlace => Boolean(place));
  }, [catalogPlaces, storedLeg, trip]);

  const placesWithVotes = useMemo(() => shortlistPlaces.map(place => {
    const userVote = yourVotes[place.id];
    const effectiveVotes = getEffectiveVotes(place, userVote);
    const topVote = getTopVote(effectiveVotes);
    const saved = storedLeg?.shortlistIds.includes(place.id) ?? false;
    const planningStatus = getPlanningStatus({ saved, topVote, userVote, effectiveVotes });

    return { ...place, effectiveVotes, userVote, planningStatus };
  }), [shortlistPlaces, storedLeg?.shortlistIds, yourVotes]);

  const filteredPlaces = useMemo(() => {
    if (filter === 'planned') return placesWithVotes.filter(place => place.planningStatus === 'planned' || place.planningStatus === 'winner');
    if (filter === 'winners') return placesWithVotes.filter(place => place.planningStatus === 'winner');
    if (filter === 'needsVote') return placesWithVotes.filter(place => !place.userVote || place.planningStatus === 'backup');
    return placesWithVotes;
  }, [filter, placesWithVotes]);

  const readyCount = placesWithVotes.filter(place => place.userVote).length;
  const winnerCount = placesWithVotes.filter(place => place.planningStatus === 'winner').length;
  const plannedPlaces = placesWithVotes.filter(place => place.planningStatus === 'planned' || place.planningStatus === 'winner');
  const plannedCount = plannedPlaces.length;
  const planLabel = plannedCount > 0
    ? `Plan ${plannedCount} winner${plannedCount === 1 ? '' : 's'}/saved`
    : 'Save votes to plan';

  const handleVote = (placeId: string, vote: Vote) => {
    setYourVotes(current => {
      if (current[placeId] === vote) {
        const next = { ...current };
        delete next[placeId];
        return next;
      }
      return { ...current, [placeId]: vote };
    });
  };

  const planShortlist = () => {
    if (storedLeg && legId) {
      const plannedIds = new Set(plannedPlaces.map(place => place.id));
      shortlistPlaces.forEach(place => {
        if (plannedIds.has(place.id)) {
          setPlaceDecision(legId, place.id, 'want');
        } else if (yourVotes[place.id] === 'skip') {
          setPlaceDecision(legId, place.id, 'skip');
        } else if (yourVotes[place.id] === 'maybe') {
          setPlaceDecision(legId, place.id, 'neutral');
        }
      });
    }
    router.push(`/leg/${legId}/itinerary`);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xxl }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </Pressable>
          <Text style={[type.body, { fontWeight: '800' }]}>Shared shortlist</Text>
          <Pressable
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surface,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="share-outline" size={18} color={colors.text} />
          </Pressable>
        </View>

        <View style={{ marginTop: spacing.lg }}>
          <Text style={type.label}>{destination} vote</Text>
          <Text style={[type.h1, { marginTop: spacing.xs }]}>Pick the places everyone can get behind.</Text>
        </View>

        <View style={{
          marginTop: spacing.lg,
          borderRadius: 12,
          backgroundColor: colors.primary,
          padding: spacing.lg,
        }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <Text style={[type.label, { color: '#FFFFFFC7' }]}>Consensus</Text>
              <Text style={{ fontFamily: fonts.serif, fontSize: 32, lineHeight: 36, color: colors.surface, marginTop: spacing.xs }}>
                {plannedCount} planned picks
              </Text>
              <Text style={[type.bodySm, { color: '#FFFFFFCF', marginTop: spacing.sm }]}>
                {winnerCount} clear {winnerCount === 1 ? 'winner' : 'winners'} plus saved places will flow into itinerary building. {readyCount} of {shortlistPlaces.length} have your vote.
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end', gap: spacing.xs }}>
              <Text style={[type.bodySm, { color: colors.surface, fontWeight: '800' }]}>
                {destination.slice(0, 3).toUpperCase()}-482
              </Text>
              <Text style={{ fontFamily: fonts.body, fontSize: 10, color: '#FFFFFFA8' }}>share code</Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg }}>
            {COMPANIONS.map(companion => (
              <View key={companion.name} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
                <View style={{
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  backgroundColor: companion.active ? colors.surface : 'rgba(255,255,255,0.16)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <Text style={{ fontFamily: fonts.body, fontSize: 12, color: companion.active ? colors.primary : colors.surface, fontWeight: '900' }}>
                    {companion.name.slice(0, 1)}
                  </Text>
                </View>
                <Text style={{ fontFamily: fonts.body, fontSize: 10, color: colors.surface, fontWeight: '800' }}>{companion.name}</Text>
                <Text style={{ fontFamily: fonts.body, fontSize: 9, color: '#FFFFFFA8' }}>{companion.status}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg }}>
          <FilterChip label="All" active={filter === 'all'} onPress={() => setFilter('all')} />
          <FilterChip label="Will plan" active={filter === 'planned'} onPress={() => setFilter('planned')} />
          <FilterChip label="Winners" active={filter === 'winners'} onPress={() => setFilter('winners')} />
          <FilterChip label="Needs vote" active={filter === 'needsVote'} onPress={() => setFilter('needsVote')} />
        </View>

        <Text style={[type.bodySm, { marginTop: spacing.sm }]}>
          Showing {filteredPlaces.length} of {placesWithVotes.length}. Your vote can be changed anytime.
        </Text>

        <View style={{ marginTop: spacing.md, gap: spacing.md }}>
          {filteredPlaces.length > 0 ? (
            filteredPlaces.map(place => (
              <VoteCard
                key={place.id}
                place={place}
                selectedVote={place.userVote}
                onVote={vote => handleVote(place.id, vote)}
              />
            ))
          ) : (
            <EmptyState
              title={placesWithVotes.length === 0 ? 'No saved places yet' : 'Nothing in this filter'}
              body={placesWithVotes.length === 0
                ? 'Save a few places from discovery, then come back to vote and plan from them.'
                : 'Try All, or change a vote to move places between planning states.'}
            />
          )}
        </View>

        <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg }}>
          <Pressable
            onPress={() => router.push(`/leg/${legId}/discovery`)}
            style={({ pressed }) => ({
              flex: 1,
              height: 54,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: colors.primary,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.8 : 1,
            })}
          >
            <Text style={[type.button, { color: colors.primary }]}>Add more</Text>
          </Pressable>
          <Pressable
            disabled={plannedCount === 0}
            onPress={planShortlist}
            style={({ pressed }) => ({
              flex: 1.2,
              height: 54,
              borderRadius: 8,
              backgroundColor: plannedCount > 0 ? colors.primary : colors.borderStrong,
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
              gap: spacing.sm,
              opacity: pressed ? 0.84 : 1,
            })}
          >
            <Ionicons name="sparkles-outline" size={18} color={colors.surface} />
            <Text style={[type.button, { color: colors.surface }]}>{planLabel}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function FilterChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        paddingVertical: 9,
        paddingHorizontal: 14,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: active ? colors.primary : colors.border,
        backgroundColor: active ? colors.primary : colors.surface,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <Text style={[type.bodySm, { color: active ? colors.surface : colors.text, fontWeight: '800' }]}>{label}</Text>
    </Pressable>
  );
}

function VoteCard({
  place,
  selectedVote,
  onVote,
}: {
  place: PlaceWithVotes;
  selectedVote?: Vote;
  onVote: (vote: Vote) => void;
}) {
  const total = Math.max(getVoteTotal(place.effectiveVotes), 1);
  const status = getCardStatus(place);

  return (
    <View style={{
      borderRadius: 12,
      borderWidth: 1,
      borderColor: place.planningStatus === 'winner' || place.planningStatus === 'planned' ? colors.primary : colors.border,
      backgroundColor: colors.surface,
      padding: spacing.md,
    }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md }}>
        <View style={{
          width: 54,
          height: 54,
          borderRadius: 10,
          backgroundColor: place.planningStatus === 'excluded' ? colors.redSoft : place.planningStatus === 'backup' ? colors.amberSoft : colors.greenSoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <Ionicons name={getPlanningIcon(place.planningStatus)} size={25} color={place.planningStatus === 'excluded' ? colors.voteSkip : colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <Text style={{ flex: 1, fontFamily: fonts.body, fontSize: 15, lineHeight: 19, color: colors.text, fontWeight: '900' }}>
              {place.name}
            </Text>
            <StatusPill status={status} />
          </View>
          <Text style={[type.bodySm, { marginTop: 2 }]}>{place.category} · {place.area} · {place.timing}</Text>
          <Text style={[type.bodySm, { marginTop: spacing.sm, color: colors.text }]}>{place.note}</Text>
          <Text style={[type.bodySm, { marginTop: spacing.xs, color: getPlanningColor(place.planningStatus), fontWeight: '800' }]}>
            {getPlanningCopy(place.planningStatus)}
          </Text>
        </View>
      </View>

      <View style={{ marginTop: spacing.md }}>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.surfaceAlt, overflow: 'hidden', flexDirection: 'row' }}>
          <View style={{ width: `${(place.effectiveVotes.want / total) * 100}%`, backgroundColor: colors.voteWant }} />
          <View style={{ width: `${(place.effectiveVotes.maybe / total) * 100}%`, backgroundColor: colors.voteNeutral }} />
          <View style={{ width: `${(place.effectiveVotes.skip / total) * 100}%`, backgroundColor: colors.voteSkip }} />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xs }}>
          <VoteCount vote="want" count={place.effectiveVotes.want} />
          <VoteCount vote="maybe" count={place.effectiveVotes.maybe} />
          <VoteCount vote="skip" count={place.effectiveVotes.skip} />
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
        {(['want', 'maybe', 'skip'] as Vote[]).map(vote => (
          <Pressable
            key={vote}
            onPress={() => onVote(vote)}
            style={({ pressed }) => ({
              flex: 1,
              height: 42,
              borderRadius: 9,
              borderWidth: 1,
              borderColor: selectedVote === vote ? VOTE_META[vote].color : colors.border,
              backgroundColor: selectedVote === vote ? VOTE_META[vote].bg : colors.surface,
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
              gap: 5,
              opacity: pressed ? 0.82 : 1,
            })}
          >
            <Ionicons name={VOTE_META[vote].icon} size={15} color={selectedVote === vote ? VOTE_META[vote].color : colors.textMuted} />
            <Text style={{
              fontFamily: fonts.body,
              fontSize: 12,
              color: selectedVote === vote ? VOTE_META[vote].color : colors.text,
              fontWeight: '800',
            }}>
              {selectedVote === vote ? `Your ${VOTE_META[vote].label}` : VOTE_META[vote].label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function StatusPill({ status }: { status: 'winner' | 'planned' | 'backup' | 'split' | 'open' }) {
  const label = status === 'winner' ? 'Winner' : status === 'planned' ? 'Saved' : status === 'backup' ? 'Backup' : status === 'split' ? 'Split' : 'Open';
  const bg = status === 'winner' || status === 'planned' ? colors.greenSoft : status === 'split' ? colors.redSoft : colors.amberSoft;
  const fg = status === 'winner' || status === 'planned' ? colors.voteWant : status === 'split' ? colors.voteSkip : colors.accent;

  return (
    <View style={{ borderRadius: 12, backgroundColor: bg, paddingHorizontal: 8, paddingVertical: 4 }}>
      <Text style={{ fontFamily: fonts.body, fontSize: 10, color: fg, fontWeight: '900' }}>{label}</Text>
    </View>
  );
}

function VoteCount({ vote, count }: { vote: Vote; count: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Ionicons name={VOTE_META[vote].icon} size={12} color={VOTE_META[vote].color} />
      <Text style={{ fontFamily: fonts.body, fontSize: 11, color: colors.textMuted, fontWeight: '800' }}>
        {count} {VOTE_META[vote].label.toLowerCase()}
      </Text>
    </View>
  );
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <View style={{
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      padding: spacing.lg,
      alignItems: 'center',
    }}>
      <Ionicons name="filter-outline" size={28} color={colors.primary} />
      <Text style={[type.h3, { marginTop: spacing.sm, textAlign: 'center' }]}>{title}</Text>
      <Text style={[type.bodySm, { marginTop: spacing.xs, textAlign: 'center' }]}>{body}</Text>
    </View>
  );
}

function resolveShortlistPlace(placeId: string, index: number, catalogPlaces: Place[]): ShortlistPlace | undefined {
  const catalogPlace = catalogPlaces.find(place => place.id === placeId);
  if (!catalogPlace) return undefined;

  const fallbackVotes: Record<Vote, number>[] = [
    { want: 2, maybe: 1, skip: 0 },
    { want: 1, maybe: 2, skip: 0 },
    { want: 2, maybe: 0, skip: 1 },
  ];
  const votes = fallbackVotes[index % fallbackVotes.length];

  return {
    id: catalogPlace.id,
    name: catalogPlace.name,
    area: catalogPlace.neighbourhood ?? catalogPlace.city,
    category: CATEGORY_LABELS[catalogPlace.category] ?? catalogPlace.category,
    note: catalogPlace.editorialBlurb,
    timing: catalogPlace.bestTime ?? 'Flexible',
    votes,
    voters: [
      { name: 'Maya', vote: votes.want > 1 ? 'want' : 'maybe' },
      { name: 'Ari', vote: votes.maybe > 1 ? 'maybe' : 'want' },
      { name: 'Noor', vote: votes.skip > 0 ? 'skip' : 'want' },
    ],
  };
}

function getEffectiveVotes(place: ShortlistPlace, userVote?: Vote) {
  const companionVotes = place.voters
    .filter(voter => voter.name !== USER_NAME)
    .reduce<Record<Vote, number>>((counts, voter) => {
      counts[voter.vote] += 1;
      return counts;
    }, { want: 0, maybe: 0, skip: 0 });

  if (userVote) companionVotes[userVote] += 1;
  return companionVotes;
}

function getVoteTotal(votes: Record<Vote, number>) {
  return votes.want + votes.maybe + votes.skip;
}

function getTopVote(votes: Record<Vote, number>): Vote {
  if (votes.skip >= votes.want && votes.skip >= votes.maybe) return 'skip';
  if (votes.want >= votes.maybe) return 'want';
  return 'maybe';
}

function getPlanningStatus({
  saved,
  topVote,
  userVote,
  effectiveVotes,
}: {
  saved: boolean;
  topVote: Vote;
  userVote?: Vote;
  effectiveVotes: Record<Vote, number>;
}): PlanningStatus {
  if (userVote === 'skip' || topVote === 'skip') return 'excluded';
  if (topVote === 'want' && effectiveVotes.want >= 3) return 'winner';
  if (saved) return 'planned';
  return 'backup';
}

function getCardStatus(place: PlaceWithVotes): 'winner' | 'planned' | 'backup' | 'split' | 'open' {
  if (place.planningStatus === 'winner') return 'winner';
  if (place.planningStatus === 'planned') return 'planned';
  if (place.planningStatus === 'backup') return 'backup';
  if (place.effectiveVotes.skip >= place.effectiveVotes.want) return 'split';
  return 'open';
}

function getPlanningCopy(status: PlanningStatus) {
  if (status === 'winner') return 'Will be planned as a clear winner.';
  if (status === 'planned') return 'Will be planned because it is saved.';
  if (status === 'backup') return 'Not planned yet; needs a stronger vote.';
  return 'Will stay out of the plan.';
}

function getPlanningColor(status: PlanningStatus) {
  if (status === 'excluded') return colors.voteSkip;
  if (status === 'backup') return colors.accent;
  return colors.voteWant;
}

function getPlanningIcon(status: PlanningStatus): keyof typeof Ionicons.glyphMap {
  if (status === 'excluded') return 'close-circle-outline';
  if (status === 'backup') return 'time-outline';
  return 'checkmark-circle-outline';
}
