import { type CSSProperties, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
	AppSidebar,
	type BedroomFilter,
	type SortFilter,
} from "@/components/app-sidebar";
import { SectionCards } from "@/components/section-cards";
import { SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowsInSimpleIcon, ArrowsOutSimpleIcon, PencilSimpleIcon, PlusIcon } from "@phosphor-icons/react";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { AddApartmentSheet } from "@/components/workspace/AddApartmentSheet";
import { ApartmentDetailsDialog } from "@/components/workspace/ApartmentDetailsDialog";
import { CompareSheet } from "@/components/workspace/CompareSheet";
import { PropertyStatsBar } from "@/components/workspace/PropertyStatsBar";
import { cn } from "@/lib/utils";

type Apartment = {
	id: string;
	address: string;
	neighborhood: string;
	rent: number;
	beds: string;
	baths: string;
	sqft: number;
	score: number;
	status: string;
	transit: string;
	note: string;
	amenities: string[];
	markerX: string;
	markerY: string;
	selected?: boolean;
};

const initialApartments: Apartment[] = [
	{
		id: "uws-201",
		address: "201 W 72nd St",
		neighborhood: "Upper West Side",
		rent: 4650,
		beds: "1 bed",
		baths: "1 bath",
		sqft: 720,
		score: 94,
		status: "Top match",
		transit: "4 min to 72 St",
		note: "Doorman line with fast daylight and a clean one-bedroom layout.",
		amenities: ["Doorman", "Laundry", "Pets", "Elevator"],
		markerX: "35%",
		markerY: "26%",
	},
	{
		id: "bk-118",
		address: "118 Wythe Ave",
		neighborhood: "Williamsburg",
		rent: 3980,
		beds: "Studio",
		baths: "1 bath",
		sqft: 560,
		score: 89,
		status: "Good value",
		transit: "7 min to Bedford Ave",
		note: "Compact but well-finished loft-style studio with skyline exposure.",
		amenities: ["Gym", "Roof deck", "Pets", "Package room"],
		markerX: "68%",
		markerY: "44%",
	},
	{
		id: "ast-44",
		address: "44-12 23rd St",
		neighborhood: "Astoria",
		rent: 3310,
		beds: "1 bed",
		baths: "1 bath",
		sqft: 640,
		score: 86,
		status: "Fast move",
		transit: "6 min to N/W",
		note: "A calmer outer-borough option with more space and lower monthly burn.",
		amenities: ["Dishwasher", "Laundry", "Elevator", "Bike room"],
		markerX: "46%",
		markerY: "58%",
	},
	{
		id: "lic-27",
		address: "27-17 42nd Rd",
		neighborhood: "Long Island City",
		rent: 5125,
		beds: "2 bed",
		baths: "2 bath",
		sqft: 940,
		score: 92,
		status: "Shared option",
		transit: "8 min to Court Sq",
		note: "Best for comparing a two-bedroom share against a higher-rent solo plan.",
		amenities: ["Concierge", "Laundry", "Terrace", "Storage"],
		markerX: "58%",
		markerY: "36%",
	},
	{
		id: "ev-92",
		address: "92 E 7th St",
		neighborhood: "East Village",
		rent: 4285,
		beds: "1 bed",
		baths: "1 bath",
		sqft: 590,
		score: 90,
		status: "Walkable",
		transit: "5 min to Astor Pl",
		note: "Good walk-up alternative with better street texture and nightlife access.",
		amenities: ["Laundry", "Pets", "Virtual doorman", "Storage"],
		markerX: "41%",
		markerY: "72%",
	},
];

function formatRent(value: number) {
	return new Intl.NumberFormat("en-US", {
		style: "currency",
		currency: "USD",
		maximumFractionDigits: 0,
	}).format(value);
}

function getMedianRent(data: Apartment[]) {
	const sorted = [...data].sort((a, b) => a.rent - b.rent);
	return sorted[Math.floor(sorted.length / 2)]?.rent ?? 0;
}

function getPriceBounds(data: Apartment[]) {
	const rents = data.map((apartment) => apartment.rent);
	const min = Math.floor(Math.min(...rents) / 100) * 100;
	const max = Math.ceil(Math.max(...rents) / 100) * 100;

	return [min, max] as [number, number];
}

function matchesBedrooms(apartment: Apartment, filter: BedroomFilter) {
	const bedrooms = apartment.beds.toLowerCase();

	switch (filter) {
		case "studio":
			return bedrooms.includes("studio");
		case "1br":
			return bedrooms.includes("1");
		case "2br":
			return bedrooms.includes("2");
		default:
			return true;
	}
}

function sortApartments(data: Apartment[], sort: SortFilter) {
	const sorted = [...data];

	switch (sort) {
		case "price-low":
			return sorted.sort((a, b) => a.rent - b.rent);
		case "price-high":
			return sorted.sort((a, b) => b.rent - a.rent);
		case "score":
			return sorted.sort((a, b) => b.score - a.score);
		default:
			return sorted;
	}
}

function uniqueApartments(apartments: Apartment[]) {
	return Array.from(
		new Map(apartments.map((apartment) => [apartment.id, apartment])).values(),
	);
}

function limitCompareSelection(ids: string[]) {
	return Array.from(new Set(ids)).slice(-3);
}

function clampPriceRange(range: [number, number], bounds: [number, number]) {
	const lower = Math.min(Math.max(range[0], bounds[0]), bounds[1]);
	const upper = Math.min(Math.max(range[1], bounds[0]), bounds[1]);

	return (lower <= upper ? [lower, upper] : [upper, lower]) as [number, number];
}

const FILTER_STORAGE_KEY = "frontend-v2:workspace-filters";

type SavedWorkspaceFilters = {
	searchQuery: string;
	bedrooms: BedroomFilter;
	priceRange: [number, number];
	sort: SortFilter;
	selectedAmenities: string[];
	selectedTransitFilters: string[];
	selectedExclusionFilters: string[];
};

function normalizeText(value: string) {
	return value.trim().toLowerCase();
}

function matchesSearch(apartment: Apartment, query: string) {
	const normalizedQuery = normalizeText(query);
	if (!normalizedQuery) {
		return true;
	}

	return [
		apartment.address,
		apartment.neighborhood,
		apartment.transit,
		apartment.status,
		apartment.note,
		apartment.amenities.join(" "),
	]
		.join(" ")
		.toLowerCase()
		.includes(normalizedQuery);
}

function matchesAmenities(apartment: Apartment, selectedAmenities: string[]) {
	return selectedAmenities.every((amenity) =>
		apartment.amenities.some(
			(item) => normalizeText(item) === normalizeText(amenity),
		),
	);
}

function parseTransitMinutes(transit: string) {
	const match = transit.match(/(\d+)\s*min/i);
	return match ? Number(match[1]) : Number.POSITIVE_INFINITY;
}

function matchesTransitFilters(
	apartment: Apartment,
	selectedTransitFilters: string[],
) {
	return selectedTransitFilters.every((filter) => {
		switch (filter) {
			case "Under 10 min to subway":
				return parseTransitMinutes(apartment.transit) <= 10;
			case "Walkable neighborhood":
				return /walk/i.test(apartment.transit) || /walk/i.test(apartment.note);
			case "Express access":
				return (
					/express/i.test(apartment.transit) || /express/i.test(apartment.note)
				);
			default:
				return true;
		}
	});
}

function matchesExclusionFilters(
	apartment: Apartment,
	selectedExclusionFilters: string[],
) {
	return selectedExclusionFilters.every((filter) => {
		switch (filter) {
			case "Walk-ups":
				return apartment.amenities.some(
					(amenity) => normalizeText(amenity) === "doorman",
				);
			case "No fee only":
				return (
					/no fee/i.test(apartment.note) || /no fee/i.test(apartment.status)
				);
			case "Short lease":
				return /short lease/i.test(apartment.note);
			case "Pets required":
				return apartment.amenities.some(
					(amenity) => normalizeText(amenity) === "pets",
				);
			default:
				return true;
		}
	});
}

function readSavedWorkspaceFilters(
	defaultPriceRange: [number, number],
): SavedWorkspaceFilters {
	if (typeof window === "undefined") {
		return {
			searchQuery: "",
			bedrooms: "all",
			priceRange: defaultPriceRange,
			sort: "featured",
			selectedAmenities: [],
			selectedTransitFilters: [],
			selectedExclusionFilters: [],
		};
	}

	try {
		const raw = window.localStorage.getItem(FILTER_STORAGE_KEY);
		if (!raw) {
			throw new Error("missing workspace filters");
		}

		const parsed = JSON.parse(raw) as Partial<SavedWorkspaceFilters>;
		return {
			searchQuery:
				typeof parsed.searchQuery === "string" ? parsed.searchQuery : "",
			bedrooms:
				parsed.bedrooms === "all" ||
				parsed.bedrooms === "studio" ||
				parsed.bedrooms === "1br" ||
				parsed.bedrooms === "2br"
					? parsed.bedrooms
					: "all",
			priceRange:
				Array.isArray(parsed.priceRange) && parsed.priceRange.length === 2
					? clampPriceRange(
							[Number(parsed.priceRange[0]), Number(parsed.priceRange[1])] as [
								number,
								number,
							],
							defaultPriceRange,
						)
					: defaultPriceRange,
			sort:
				parsed.sort === "featured" ||
				parsed.sort === "price-low" ||
				parsed.sort === "price-high" ||
				parsed.sort === "score"
					? parsed.sort
					: "featured",
			selectedAmenities: Array.isArray(parsed.selectedAmenities)
				? parsed.selectedAmenities
				: [],
			selectedTransitFilters: Array.isArray(parsed.selectedTransitFilters)
				? parsed.selectedTransitFilters
				: [],
			selectedExclusionFilters: Array.isArray(parsed.selectedExclusionFilters)
				? parsed.selectedExclusionFilters
				: [],
		};
	} catch {
		return {
			searchQuery: "",
			bedrooms: "all",
			priceRange: defaultPriceRange,
			sort: "featured",
			selectedAmenities: [],
			selectedTransitFilters: [],
			selectedExclusionFilters: [],
		};
	}
}

function saveWorkspaceFilters(filters: SavedWorkspaceFilters) {
	if (typeof window === "undefined") {
		return;
	}

	window.localStorage.setItem(FILTER_STORAGE_KEY, JSON.stringify(filters));
}

function MapViewport({
	apartment,
	apartments,
	onSelectApartment,
	pinsVisible,
	onTogglePins,
	onRecenter,
	mapFocusLabel,
}: {
	apartment: Apartment;
	apartments: Apartment[];
	onSelectApartment: (id: string) => void;
	pinsVisible: boolean;
	onTogglePins: () => void;
	onRecenter: () => void;
	mapFocusLabel: string;
}) {
	const [selectedCardOpen, setSelectedCardOpen] = useState(false);

	return (
		<Card className="flex h-full flex-col overflow-hidden">
			<CardHeader className="flex-row items-start justify-between gap-3 border-b">
				<div className="space-y-1">
					<CardTitle className="text-base">Map viewport</CardTitle>
					<CardDescription>
						Quiet context surface. Keep it wide and low-noise.
					</CardDescription>
				</div>
				<div className="flex items-center gap-2">
					<Badge variant="secondary">{apartment.score} score</Badge>
				</div>
			</CardHeader>

			<CardContent className="relative min-h-0 flex-1 p-0">
				<div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_hsl(var(--muted)),_transparent_34%),linear-gradient(135deg,_hsl(var(--background))_0%,_hsl(var(--background))_100%)]" />
				<div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(0,0,0,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.035)_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] opacity-35" />

				<div className="absolute top-4 left-4 z-10 flex flex-wrap gap-2">
					<Badge variant="secondary">Heat map</Badge>
					<Badge variant="outline">Transit layer</Badge>
					<Badge variant="outline">
						{pinsVisible ? "Pins" : "Pins hidden"}
					</Badge>
					<Badge variant="outline">{mapFocusLabel}</Badge>
				</div>

				<div className="absolute top-4 right-4 z-10 flex gap-2">
					<Button variant="outline" size="sm" onClick={onRecenter}>
						Recenter
					</Button>
					<Button variant="outline" size="sm" onClick={onTogglePins}>
						{pinsVisible ? "Hide pins" : "Show pins"}
					</Button>
				</div>

				<Card
					className="absolute bottom-4 left-4 z-10 w-[min(100%,18rem)] sm:w-[min(20rem,calc(100%-2rem))] lg:w-[min(24rem,calc(100%-2rem))] border-border/80 bg-card shadow-md"
					size="sm"
				>
					<CardHeader className="space-y-1.5 p-3">
						<div className="flex items-start justify-between gap-2">
							<div className="space-y-0.5">
								<CardTitle className="text-sm">Selected apartment</CardTitle>
								<CardDescription className="text-xs">
									{apartment.address}
								</CardDescription>
								<div className="flex items-center gap-2 text-xs text-muted-foreground">
									<Badge variant="outline" className="px-2 py-0.5 text-[11px]">
										Transit
									</Badge>
									<span>{apartment.transit}</span>
								</div>
							</div>
							<div className="flex items-center gap-2">
								<Badge variant="secondary" className="shrink-0">
									{apartment.status}
								</Badge>
								<Button
									variant="ghost"
									size="icon-sm"
									className="shrink-0"
									aria-label={selectedCardOpen ? "Collapse selected apartment card" : "Expand selected apartment card"}
									title={selectedCardOpen ? "Collapse selected apartment card" : "Expand selected apartment card"}
									onClick={() => setSelectedCardOpen((value) => !value)}
								>
									{selectedCardOpen ? (
										<ArrowsInSimpleIcon data-icon="inline-start" />
									) : (
										<ArrowsOutSimpleIcon data-icon="inline-start" />
									)}
								</Button>
							</div>
						</div>
					</CardHeader>
					<Collapsible
						open={selectedCardOpen}
						onOpenChange={setSelectedCardOpen}
					>
						<CollapsibleContent>
							<CardContent className="grid gap-2.5 p-3 pt-0">
								<PropertyStatsBar
									variant="bare"
									rent={formatRent(apartment.rent)}
									beds={apartment.beds}
									sqft={apartment.sqft}
								/>
								<Separator />
								<div className="flex flex-wrap gap-1.5">
									{apartment.amenities.map((amenity) => (
										<Badge
											key={amenity}
											variant="outline"
											className="px-2 py-0.5 text-[11px]"
										>
											{amenity}
										</Badge>
									))}
								</div>
							</CardContent>
						</CollapsibleContent>
					</Collapsible>
				</Card>

				{pinsVisible
					? apartments.map((item, index) => {
							const selected = item.id === apartment.id;

							return (
								<button
									key={item.id}
									type="button"
									aria-label={`Select ${item.address}`}
									onClick={() => onSelectApartment(item.id)}
									className={cn(
										"absolute -translate-x-1/2 -translate-y-1/2 rounded-full border px-3 py-1.5 text-xs font-medium shadow-lg transition-all",
										selected
											? "border-primary bg-primary text-primary-foreground scale-110"
											: "border-border bg-card hover:bg-muted",
									)}
									style={{ left: item.markerX, top: item.markerY }}
								>
									{index + 1}
								</button>
							);
						})
					: null}
			</CardContent>
		</Card>
	);
}

function ApartmentTable({
	data,
	selectedId,
	compareSelectedIds,
	canCompare,
	onCompareSelectedIdsChange,
	onSelect,
	onCompare,
	onAddApartment,
	onEditApartment,
	canEditApartment,
	onOpenDetails,
	dockOpen,
}: {
	data: Apartment[];
	selectedId: string;
	compareSelectedIds: string[];
	canCompare: boolean;
	onCompareSelectedIdsChange: (ids: string[]) => void;
	onSelect: (id: string) => void;
	onCompare: () => void;
	onAddApartment: (trigger?: HTMLElement) => void;
	onEditApartment: (trigger?: HTMLElement) => void;
	canEditApartment: boolean;
	onOpenDetails: (id: string) => void;
	dockOpen: boolean;
}) {
	const allowSelectAll = data.length <= 3;
	const allChecked =
		allowSelectAll && compareSelectedIds.length === data.length;
	const someChecked =
		allowSelectAll && compareSelectedIds.length > 0 && !allChecked;

	return (
		<Card className="flex h-full flex-col overflow-hidden rounded-4xl border-border/80 bg-card shadow-md">
			<CardHeader
				className={cn(
					"border-b",
					dockOpen
						? "flex-row items-start justify-between gap-3 py-3"
						: "flex-row items-center justify-between gap-2 py-2",
				)}
			>
				{dockOpen ? (
					<>
						<div className="space-y-1">
							<CardTitle className="text-base">Datatable</CardTitle>
							<CardDescription>
								Main comparison lane for the workspace.
							</CardDescription>
						</div>
						<CardAction className="flex items-center gap-2">
							<Badge variant="secondary">{data.length} listings</Badge>
							<Button
								variant="outline"
								size="sm"
								onClick={(event) => onAddApartment(event.currentTarget)}
							>
								<PlusIcon data-icon="inline-start" />
								Add
							</Button>
							<Button
								variant="outline"
								size="sm"
								disabled={!canEditApartment}
								onClick={(event) => onEditApartment(event.currentTarget)}
							>
								<PencilSimpleIcon data-icon="inline-start" />
								Edit
							</Button>
							<CollapsibleTrigger asChild>
								<Button variant="outline" size="sm">
									<ArrowsInSimpleIcon data-icon="inline-start" />
									Collapse
								</Button>
							</CollapsibleTrigger>
						</CardAction>
					</>
				) : (
					<CollapsibleTrigger asChild>
						<button
							type="button"
							className="flex w-full items-center justify-between gap-2 rounded-none px-3 py-1.5 text-left hover:bg-muted/30"
						>
							<div className="flex items-center gap-2">
								<CardTitle className="text-sm">Datatable</CardTitle>
								<Badge variant="secondary">{data.length} listings</Badge>
							</div>
							<Button variant="ghost" size="xs" className="h-6 px-2">
								<ArrowsOutSimpleIcon data-icon="inline-start" />
								Expand
							</Button>
						</button>
					</CollapsibleTrigger>
				)}
			</CardHeader>

			<CollapsibleContent>
				<CardContent className="min-h-0 flex-1 p-0">
					<ScrollArea className="h-full">
						<div className="p-4">
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead className="w-12">
											{allowSelectAll ? (
												<Checkbox
													aria-label="Select all apartments for compare"
													checked={
														allChecked
															? true
															: someChecked
																? "indeterminate"
																: false
													}
													onCheckedChange={(checked) => {
														onCompareSelectedIdsChange(
															checked
																? limitCompareSelection(
																		data.map((apartment) => apartment.id),
																	)
																: [],
														);
													}}
												/>
											) : (
												<span className="text-xs uppercase tracking-wide text-muted-foreground">
													Compare
												</span>
											)}
										</TableHead>
									<TableHead>Apartment</TableHead>
										<TableHead>Rent</TableHead>
										<TableHead>Beds</TableHead>
										<TableHead>Baths</TableHead>
										<TableHead>Sqft</TableHead>
										<TableHead>Score</TableHead>
										<TableHead>Status</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{data.map((apartment) => {
										const selected = apartment.id === selectedId;
										const checked = compareSelectedIds.includes(apartment.id);

										return (
											<TableRow
												key={apartment.id}
												className={cn(
													"cursor-pointer transition-colors",
													selected
														? "bg-muted/30 [&>td]:bg-muted/30"
														: "hover:bg-muted/20 [&>td]:hover:bg-muted/20",
												)}
												onClick={() => onSelect(apartment.id)}
												onDoubleClick={() => onOpenDetails(apartment.id)}
											>
												<TableCell className="w-10 align-top pr-2">
													<Checkbox
														aria-label={`Select ${apartment.address} for compare`}
														checked={checked}
														onCheckedChange={(nextChecked) => {
															onCompareSelectedIdsChange(
																nextChecked
																	? limitCompareSelection([
																			...compareSelectedIds,
																			apartment.id,
																		])
																	: compareSelectedIds.filter(
																			(id) => id !== apartment.id,
																		),
															);
														}}
													/>
												</TableCell>
												<TableCell className="align-top pl-2">
													<div className="space-y-1">
														<div className="font-medium">
															{apartment.address}
														</div>
														<div className="text-xs text-muted-foreground">
															{apartment.neighborhood}
														</div>
													</div>
												</TableCell>
												<TableCell>{formatRent(apartment.rent)}</TableCell>
												<TableCell>{apartment.beds}</TableCell>
												<TableCell>{apartment.baths}</TableCell>
												<TableCell>{apartment.sqft}</TableCell>
												<TableCell>
													<Badge variant="secondary">{apartment.score}</Badge>
												</TableCell>
												<TableCell>
													<Badge variant={selected ? "default" : "outline"}>
														{apartment.status}
													</Badge>
												</TableCell>
											</TableRow>
										);
									})}
								</TableBody>
							</Table>
						</div>
					</ScrollArea>
				</CardContent>

				<CardFooter className="border-t px-4 py-3">
					<div className="flex w-full items-center justify-between gap-3 text-sm text-muted-foreground">
						<div className="flex items-center gap-2">
							<span>Add/Edit live in the datatable header. Checkboxes build the compare set.</span>
							<span>Double-click opens read-only details.</span>
							<Badge variant="outline">
								{compareSelectedIds.length}/3 checked
							</Badge>
						</div>
						<div className="flex gap-2">
							<Button variant="outline" size="sm">
								Export
							</Button>
							<Button
								variant="outline"
								size="sm"
								disabled={!canCompare}
								onClick={() => {
									if (canCompare) {
										onCompare();
									}
								}}
							>
								Compare checked
							</Button>
						</div>
					</div>
				</CardFooter>
			</CollapsibleContent>
		</Card>
	);
}

function App() {
	const priceRangeBounds = useMemo(() => getPriceBounds(initialApartments), []);
	const savedFilters = useMemo(
		() => readSavedWorkspaceFilters(priceRangeBounds),
		[priceRangeBounds],
	);

	const [apartments, setApartments] = useState(initialApartments);
	const [selectedId, setSelectedId] = useState(initialApartments[0].id);
	const [compareOpen, setCompareOpen] = useState(false);
	const [detailsOpen, setDetailsOpen] = useState(false);
	const [detailsApartmentId, setDetailsApartmentId] = useState<string | null>(
		null,
	);
	const [apartmentSheetOpen, setApartmentSheetOpen] = useState(false);
	const [apartmentSheetMode, setApartmentSheetMode] = useState<
		"create" | "edit"
	>("create");
	const [apartmentSheetTarget, setApartmentSheetTarget] =
		useState<Apartment | null>(null);
	const apartmentSheetReturnFocusRef = useRef<HTMLElement | null>(null);
	const [tableDockOpen, setTableDockOpen] = useState(true);
	const [searchQuery, setSearchQuery] = useState(savedFilters.searchQuery);
	const [bedrooms, setBedrooms] = useState<BedroomFilter>(
		savedFilters.bedrooms,
	);
	const [sort, setSort] = useState<SortFilter>(savedFilters.sort);
	const [priceRange, setPriceRange] = useState<[number, number]>(
		savedFilters.priceRange,
	);
	const [selectedAmenities, setSelectedAmenities] = useState<string[]>(
		savedFilters.selectedAmenities,
	);
	const [selectedTransitFilters, setSelectedTransitFilters] = useState<
		string[]
	>(savedFilters.selectedTransitFilters);
	const [selectedExclusionFilters, setSelectedExclusionFilters] = useState<
		string[]
	>(savedFilters.selectedExclusionFilters);
	const [compareSelectedIds, setCompareSelectedIds] = useState<string[]>([]);
	const [pinsVisible, setPinsVisible] = useState(true);
	const [mapFocusMode, setMapFocusMode] = useState<"selected" | "filtered">(
		"selected",
	);

	const filteredApartments = useMemo(
		() =>
			apartments.filter(
				(apartment) =>
					matchesSearch(apartment, searchQuery) &&
					matchesBedrooms(apartment, bedrooms) &&
					(apartment.rent === 0 ||
						(apartment.rent >= priceRange[0] &&
							apartment.rent <= priceRange[1])) &&
					matchesAmenities(apartment, selectedAmenities) &&
					matchesTransitFilters(apartment, selectedTransitFilters) &&
					matchesExclusionFilters(apartment, selectedExclusionFilters),
			),
		[
			apartments,
			bedrooms,
			priceRange,
			searchQuery,
			selectedAmenities,
			selectedExclusionFilters,
			selectedTransitFilters,
		],
	);

	const visibleApartments = useMemo(
		() => sortApartments(filteredApartments, sort),
		[filteredApartments, sort],
	);

	const selectedApartment =
		visibleApartments.find((apartment) => apartment.id === selectedId) ??
		visibleApartments[0] ??
		apartments[0];
	const activeSelectedId = visibleApartments.some(
		(apartment) => apartment.id === selectedId,
	)
		? selectedId
		: selectedApartment.id;

	const normalizedCompareSelectedIds = useMemo(
		() => limitCompareSelection(compareSelectedIds),
		[compareSelectedIds],
	);

	const compareApartments = uniqueApartments([
		selectedApartment,
		...visibleApartments.filter((apartment) =>
			normalizedCompareSelectedIds.includes(apartment.id),
		),
	]).slice(0, 3);
	const canCompare = normalizedCompareSelectedIds.length >= 2;
	const detailsApartment =
		apartments.find((apartment) => apartment.id === detailsApartmentId) ??
		selectedApartment;

	const medianRent = getMedianRent(filteredApartments);

	function handleSaveApartment(apartment: {
		id?: string;
		address: string;
		neighborhood: string;
		rent: number;
		beds: string;
		baths: string;
		sqft: number;
		score: number;
		status: string;
		transit: string;
		note: string;
		amenities: string[];
		selected: boolean;
	}) {
		const normalizedAddress = normalizeText(apartment.address);
		const duplicate = apartments.some((current) => {
			if (current.id === apartment.id) {
				return false;
			}

			return normalizeText(current.address) === normalizedAddress;
		});

		if (duplicate) {
			toast.error("That address already exists in the list.");
			return;
		}

		const baseApartment =
			apartmentSheetMode === "edit" ? apartmentSheetTarget : null;
		const nextApartment: Apartment = {
			id:
				apartment.id ??
				`${apartment.address
					.toLowerCase()
					.replace(/[^a-z0-9]+/g, "-")
					.replace(/^-+|-+$/g, "")}-${Date.now().toString(36)}`,
			address: apartment.address,
			neighborhood: apartment.neighborhood,
			rent: apartment.rent,
			beds: apartment.beds,
			baths: apartment.baths,
			sqft: apartment.sqft,
			score: apartment.score,
			status: apartment.status,
			transit: apartment.transit,
			note: apartment.note,
			amenities: apartment.amenities,
			selected: apartment.selected,
			markerX: baseApartment?.markerX ?? "50%",
			markerY: baseApartment?.markerY ?? "50%",
		};

		setApartments((current) => {
			if (apartment.id) {
				return current.map((item) =>
					item.id === apartment.id ? nextApartment : item,
				);
			}

			return [nextApartment, ...current];
		});

		if (apartment.selected) {
			setSelectedId(nextApartment.id);
		}

		toast.success(apartment.id ? "Apartment updated." : "Apartment added.");
	}

	function handleApartmentSheetOpenChange(nextOpen: boolean) {
		setApartmentSheetOpen(nextOpen);

		if (!nextOpen) {
			const trigger = apartmentSheetReturnFocusRef.current;
			if (trigger) {
				window.setTimeout(() => {
					trigger.focus();
				}, 0);
			}
		}
	}

	function handleSaveFilters() {
		saveWorkspaceFilters({
			searchQuery,
			bedrooms,
			priceRange,
			sort,
			selectedAmenities,
			selectedTransitFilters,
			selectedExclusionFilters,
		});
		toast.success("Filter set saved locally.");
	}

	function openAddApartment(trigger?: HTMLElement) {
		apartmentSheetReturnFocusRef.current = trigger ?? null;
		setApartmentSheetMode("create");
		setApartmentSheetTarget(null);
		setApartmentSheetOpen(true);
	}

	function openEditApartment(trigger?: HTMLElement) {
		apartmentSheetReturnFocusRef.current = trigger ?? null;
		setApartmentSheetMode("edit");
		setApartmentSheetTarget(selectedApartment);
		setApartmentSheetOpen(true);
	}

	function handleSearchQueryChange(value: string) {
		setSearchQuery(value);
		setMapFocusMode("filtered");
	}

	function handleBedroomsChange(value: BedroomFilter) {
		setBedrooms(value);
		setMapFocusMode("filtered");
	}

	function handlePriceRangeChange(value: [number, number]) {
		setPriceRange(value);
		setMapFocusMode("filtered");
	}

	function handleSortChange(value: SortFilter) {
		setSort(value);
		setMapFocusMode("filtered");
	}

	function handleAmenityToggle(value: string, checked: boolean) {
		setSelectedAmenities((current) =>
			checked
				? Array.from(new Set([...current, value]))
				: current.filter((item) => item !== value),
		);
		setMapFocusMode("filtered");
	}

	function handleTransitToggle(value: string, checked: boolean) {
		setSelectedTransitFilters((current) =>
			checked
				? Array.from(new Set([...current, value]))
				: current.filter((item) => item !== value),
		);
		setMapFocusMode("filtered");
	}

	function handleExclusionToggle(value: string, checked: boolean) {
		setSelectedExclusionFilters((current) =>
			checked
				? Array.from(new Set([...current, value]))
				: current.filter((item) => item !== value),
		);
		setMapFocusMode("filtered");
	}

	function handleCompareSelectedIdsChange(ids: string[]) {
		setCompareSelectedIds(limitCompareSelection(ids));
	}

	function openDetails(apartmentId: string) {
		setDetailsApartmentId(apartmentId);
		setDetailsOpen(true);
	}

	function handleRecenter() {
		setMapFocusMode("selected");
		toast.success(`Centered on ${selectedApartment.address}`);
	}

	function handleTogglePins() {
		setPinsVisible((current) => !current);
		toast.success(pinsVisible ? "Pins hidden." : "Pins shown.");
	}

	return (
		<SidebarProvider
			style={
				{
					"--sidebar-width": "15.5rem",
					"--sidebar-width-mobile": "18rem",
					"--header-height": "calc(var(--spacing) * 12)",
				} as CSSProperties
			}
		>
			<AppSidebar
				searchQuery={searchQuery}
				onSearchQueryChange={handleSearchQueryChange}
				bedrooms={bedrooms}
				onBedroomsChange={handleBedroomsChange}
				priceRangeBounds={priceRangeBounds}
				priceRange={priceRange}
				onPriceRangeChange={handlePriceRangeChange}
				sort={sort}
				onSortChange={handleSortChange}
				selectedAmenities={selectedAmenities}
				onAmenityToggle={handleAmenityToggle}
				selectedTransitFilters={selectedTransitFilters}
				onTransitToggle={handleTransitToggle}
				selectedExclusionFilters={selectedExclusionFilters}
				onExclusionToggle={handleExclusionToggle}
				onSaveFilters={handleSaveFilters}
			/>
			<SidebarInset>
				<SiteHeader
					selectedApartment={selectedApartment.address}
					totalListings={filteredApartments.length}
				/>
				<div className="flex flex-1 flex-col gap-6 p-6 pt-6 @container/main">
					<SectionCards
						totalListings={filteredApartments.length}
						medianRent={
							filteredApartments.length > 0 ? formatRent(medianRent) : "—"
						}
						bestScore={
							filteredApartments.length > 0
								? Math.max(
										...filteredApartments.map((apartment) => apartment.score),
									)
								: 0
						}
						selectedApartment={selectedApartment.address}
					/>

					<div className="relative flex-1 min-h-[46rem]">
						<MapViewport
							apartment={selectedApartment}
							apartments={visibleApartments}
							onSelectApartment={setSelectedId}
							pinsVisible={pinsVisible}
							onTogglePins={handleTogglePins}
							onRecenter={handleRecenter}
							mapFocusLabel={
								mapFocusMode === "selected" ? "Selected focus" : "Filtered view"
							}
						/>
						<div className="absolute inset-x-4 bottom-4 z-20 lg:left-auto lg:right-4 lg:w-[min(44rem,calc(100%-2rem))]">
							<Collapsible open={tableDockOpen} onOpenChange={setTableDockOpen}>
								<ApartmentTable
									data={visibleApartments}
									selectedId={activeSelectedId}
									compareSelectedIds={normalizedCompareSelectedIds}
									canCompare={canCompare}
									onCompareSelectedIdsChange={handleCompareSelectedIdsChange}
									onSelect={setSelectedId}
									onCompare={() => setCompareOpen(true)}
									onAddApartment={openAddApartment}
									onEditApartment={openEditApartment}
									canEditApartment={Boolean(selectedApartment)}
									onOpenDetails={openDetails}
									dockOpen={tableDockOpen}
								/>
							</Collapsible>
						</div>
					</div>
				</div>
				<CompareSheet
					open={compareOpen}
					onOpenChange={setCompareOpen}
					apartments={compareApartments}
					onSelectApartment={setSelectedId}
				/>
				<ApartmentDetailsDialog
					open={detailsOpen}
					apartment={detailsApartment}
					onOpenChange={setDetailsOpen}
					onFocusApartment={(id) => {
						setSelectedId(id);
						setDetailsOpen(false);
					}}
				/>
				<AddApartmentSheet
					open={apartmentSheetOpen}
					mode={apartmentSheetMode}
					apartment={apartmentSheetTarget}
					existingAddresses={apartments.map((item) => ({
						id: item.id,
						address: item.address,
					}))}
					onOpenChange={handleApartmentSheetOpenChange}
					onSaveApartment={handleSaveApartment}
				/>
			</SidebarInset>
		</SidebarProvider>
	);
}

export default App;
