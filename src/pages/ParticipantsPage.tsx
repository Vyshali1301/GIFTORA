import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Search, Trash2, UserPlus, Users } from 'lucide-react';
import { AppLayout } from '../components/layouts/AppLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { DemoBanner } from '../components/ui/DemoBanner';
import { useDemoStore } from '../context/DemoStoreContext';

export const ParticipantsPage: React.FC = () => {
  const { eventId } = useParams<{ eventId: string }>();
  const { events, addParticipant, removeParticipant } = useDemoStore();

  const event = events.find((e) => e.id === eventId) ?? events[0];
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);

  if (!event) {
    return (
      <AppLayout>
        <Card className="p-8 text-center">No event found.</Card>
      </AppLayout>
    );
  }

  const filtered = event.participants.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.email.toLowerCase().includes(search.toLowerCase())
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter a participant name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    addParticipant(event.id, {
      name: name.trim(),
      email: email.trim(),
      status: 'invited',
    });
    setName('');
    setEmail('');
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <Link
          to={`/events/${event.id}`}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#6E4F58] hover:text-[#A51F38]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to {event.name}
        </Link>

        <div className="space-y-1">
          <h1 className="font-serif text-3xl font-bold text-[#651D32]">
            Participant Management
          </h1>
          <p className="text-sm text-[#6E4F58]">
            Add or remove demo participants in <strong>{event.name}</strong>.
          </p>
        </div>

        <DemoBanner message="Adding or removing participants updates local browser demo state only; no real invitation emails are sent." />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Add Participant Form */}
          <Card className="lg:col-span-4 p-6 h-fit space-y-4">
            <h2 className="font-serif text-xl font-bold text-[#651D32]">
              Invite Participant (Demo)
            </h2>
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-[#A51F38]/40 bg-[#A51F38]/10 px-3 py-2 text-xs text-[#A51F38]"
              >
                {error}
              </div>
            )}
            <form onSubmit={handleAdd} className="space-y-3" noValidate>
              <div>
                <label htmlFor="part-name" className="block text-xs font-medium text-[#651D32] mb-1">
                  Full Name
                </label>
                <input
                  id="part-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Oliver Grant"
                  className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-3.5 py-2 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="part-email" className="block text-xs font-medium text-[#651D32] mb-1">
                  Email Address
                </label>
                <input
                  id="part-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="oliver@example.com"
                  className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-3.5 py-2 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                />
              </div>
              <Button type="submit" fullWidth>
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                Add to Circle
              </Button>
            </form>
          </Card>

          {/* Participant List */}
          <Card className="lg:col-span-8 p-6 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="font-serif text-xl font-bold text-[#651D32]">
                Guest List ({filtered.length})
              </h2>
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#6E4F58]" aria-hidden="true" />
                <input
                  type="search"
                  aria-label="Filter participants"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter by name or email..."
                  className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 py-2 pl-9 pr-3 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D99AA8] py-12 text-center space-y-2">
                <Users className="mx-auto h-8 w-8 text-[#D99AA8]" aria-hidden="true" />
                <p className="text-sm font-medium text-[#651D32]">No participants match</p>
                <p className="text-xs text-[#6E4F58]">
                  Try clearing your search or invite someone new.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#D99AA8]/25">
                {filtered.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#651D32] text-xs font-semibold text-[#FFF8F0]">
                        {p.initials}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[#651D32]">{p.name}</p>
                        <p className="text-xs text-[#6E4F58]">{p.email}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <Badge tone={p.status === 'preferences-set' ? 'pine' : p.status === 'joined' ? 'gold' : 'blush'}>
                        {p.status.replace('-', ' ')}
                      </Badge>
                      {p.role !== 'host' && (
                        confirmRemoveId === p.id ? (
                          <div className="flex items-center gap-1.5">
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => {
                                removeParticipant(event.id, p.id);
                                setConfirmRemoveId(null);
                              }}
                            >
                              Confirm
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setConfirmRemoveId(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Remove ${p.name}`}
                            onClick={() => setConfirmRemoveId(p.id)}
                            className="rounded-lg p-2 text-[#6E4F58] hover:bg-[#F3DDE1]/60 hover:text-[#A51F38] cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </AppLayout>
  );
};
