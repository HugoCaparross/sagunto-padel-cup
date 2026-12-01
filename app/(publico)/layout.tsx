import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import { cerrarSesion } from "@/actions/auth";
import { usuarioActual } from "@/lib/auth/organizador";

export default async function LayoutPublico({
    children,
}: Readonly<{ children: React.ReactNode }>) {
    const logueado = (await usuarioActual()) !== null;

    return (
        <>
            <SiteHeader logueado={logueado} accionSalir={cerrarSesion} />
            <div className="site-content ">{children}</div>
            <SiteFooter />
        </>
    );
}