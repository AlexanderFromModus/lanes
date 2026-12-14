import AppRailLayout from '@/layouts/app/app-rail-layout';
import type { BreadcrumbItem } from '@/types';

export default function AppLayout({
    breadcrumbs = [],
    children,
}: {
    breadcrumbs?: BreadcrumbItem[];
    children: React.ReactNode;
}) {
    return <AppRailLayout breadcrumbs={breadcrumbs}>{children}</AppRailLayout>;
}
