export type BedroomFilter = "all" | "studio" | "1br" | "2br"
export type SortFilter = "featured" | "price-low" | "price-high" | "score"

export type Apartment = {
    id: string
    address: string
    neighborhood: string
    rent: number
    beds: string
    baths: string
    sqft: number
    score: number
    status: string
    transit: string
    note: string
    amenities: string[]
    lat: number
    lng: number
    selected?: boolean
}

export type ApartmentInput = Omit<Apartment, "lat" | "lng" | "id"> & {
    id?: string
}
