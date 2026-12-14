export type Member = {
    id: number;
    name: string;
    email: string;
    avatar: string | null;
    initials: string;
    role: 'owner' | 'member' | null;
};

export type Label = {
    id: number;
    name: string | null;
    color: string;
};

export type CardSummary = {
    id: number;
    list_id: number;
    title: string;
    position: number;
    due_at: string | null;
    completed_at: string | null;
    has_description: boolean;
    label_ids: number[];
    member_ids: number[];
    comments_count: number;
    attachments_count: number;
    checklist_items_count: number;
    checklist_items_done_count: number;
};

export type BoardList = {
    id: number;
    name: string;
    color: string | null;
    position: number;
    cards: CardSummary[];
};

export type Board = {
    id: number;
    name: string;
    color: string;
    owner_id: number;
    is_owner: boolean;
    lists: BoardList[];
    labels: Label[];
    members: Member[];
    cards_count?: number;
    updated_at: string | null;
};

export type ChecklistItem = { id: number; body: string; is_done: boolean };
export type Checklist = { id: number; title: string; items: ChecklistItem[] };

export type CardComment = {
    id: number;
    body: string;
    user: { id: number; name: string; avatar: string | null } | null;
    created_at: string | null;
    can_delete: boolean;
};

export type Attachment = {
    id: number;
    name: string;
    mime: string | null;
    size: number;
    is_image: boolean;
    url: string;
    user: string | null;
    created_at: string | null;
};

export type CardDetail = {
    id: number;
    board_id: number;
    list_id: number;
    list_name: string;
    title: string;
    description: string | null;
    due_at: string | null;
    completed_at: string | null;
    created_at: string | null;
    creator: string | null;
    labels: Label[];
    members: Member[];
    checklists: Checklist[];
    comments: CardComment[];
    attachments: Attachment[];
};
