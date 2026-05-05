export type Apartment = {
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
	lat: number;
	lng: number;
	selected?: boolean;
};
