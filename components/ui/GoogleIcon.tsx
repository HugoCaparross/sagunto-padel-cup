import {
    ArrowDown,
    ArrowRight,
    ArrowUpRight,
    Calendar,
    CalendarCheck,
    CalendarDays,
    Camera,
    ChartColumn,
    Check,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ChevronUp,
    CircleCheck,
    CircleDot,
    CircleUser,
    ExternalLink,
    LayoutGrid,
    Landmark,
    Lock,
    MapPin,
    Medal,
    Megaphone,
    Music,
    Newspaper,
    Trophy,
    TrendingUp,
    Upload,
    User,
    UserPlus,
    Users,
    Wallet,
    X,
    Clock,
    type LucideIcon,
} from "lucide-react";

// Nombres de icono estables para el resto de la app.
// Se mapean a iconos de Lucide: https://lucide.dev/icons
const ICONOS = {
    account_balance: Landmark,
    account_circle: CircleUser,
    arrow_downward: ArrowDown,
    arrow_forward: ArrowRight,
    arrow_outward: ArrowUpRight,
    calendar_month: CalendarDays,
    campaign: Megaphone,
    category: LayoutGrid,
    check: Check,
    check_circle: CircleCheck,
    chevron_left: ChevronLeft,
    chevron_right: ChevronRight,
    close: X,
    emoji_events: Trophy,
    event: Calendar,
    event_available: CalendarCheck,
    group: User,
    groups: Users,
    keyboard_arrow_down: ChevronDown,
    keyboard_arrow_up: ChevronUp,
    leaderboard: ChartColumn,
    location_on: MapPin,
    lock: Lock,
    music_note: Music,
    newspaper: Newspaper,
    open_in_new: ExternalLink,
    payments: Wallet,
    person: User,
    person_add: UserPlus,
    photo_camera: Camera,
    schedule: Clock,
    sports_score: Medal,
    sports_tennis: CircleDot,
    trending_up: TrendingUp,
    upload: Upload,
} satisfies Record<string, LucideIcon>;

export type GoogleIconName = keyof typeof ICONOS;

type Props = {
    name: GoogleIconName;
    className?: string;
    /** Trazo más grueso, para estados activos o destacados. */
    filled?: boolean;
};

export default function GoogleIcon({ name, className = "", filled = false }: Props) {
    const Icono = ICONOS[name];
    return (
        <Icono
            aria-hidden="true"
            focusable="false"
            strokeWidth={filled ? 2.5 : 2}
            className={`google-icon ${className}`.trim()}
        />
    );
}