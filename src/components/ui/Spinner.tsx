export function Spinner({ full = true }: { full?: boolean }) {
    return (
        <div data-memuat="" className={full ?"flex h-full min-h-[50vh] items-center justify-center" : "flex items-center justify-center p-4"}>
            <div className="flex flex-col items-center gap-3">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-base-300 border-t-primary" />
                {full && <span className="text-xs font-medium tracking-wide text-base-content/50">Memuat data...</span>}
            </div>
        </div>
    );
}