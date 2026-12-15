// ============================================================================
// Kastoria FC Booking System - MongoDB 8 Aggregations & Updates (Παραδοτέο Π4)
// Εκτέλεση μέσω mongosh: mongosh database/mongodb/aggregations.js
// ============================================================================

db = db.getSiblingDB("kastoria_fc");

print("=== 1. FACETED SEARCH PIPELINE ($match, $facet, $unwind, $group) ===");
const facetedSearchResult = db.seats_catalog.aggregate([
  {
    $match: {
      "features.has_roof": true,
      "features.visibility": { $in: ["άριστη", "καλή"] }
    }
  },
  {
    $facet: {
      matching_seats: [
        { $sort: { "rating_stats.avg_rating": -1, seat_id: 1 } },
        { $limit: 5 },
        {
          $project: {
            _id: 0,
            seat_id: 1,
            section: 1,
            section_name: 1,
            row_number: 1,
            seat_number: 1,
            price_tier: 1,
            "features.seat_type": 1,
            amenities: 1,
            avg_rating: "$rating_stats.avg_rating"
          }
        }
      ],
      by_section: [
        {
          $group: {
            _id: { code: "$section", name: "$section_name" },
            available_seats: { $sum: 1 }
          }
        },
        { $sort: { "_id.code": 1 } }
      ],
      by_seat_type: [
        {
          $group: {
            _id: "$features.seat_type",
            count: { $sum: 1 }
          }
        },
        { $sort: { count: -1 } }
      ],
      by_amenity: [
        { $unwind: "$amenities" },
        {
          $group: {
            _id: "$amenities",
            seats_with_amenity: { $sum: 1 }
          }
        },
        { $sort: { seats_with_amenity: -1 } }
      ]
    }
  }
]).toArray();

printjson(facetedSearchResult);


print("\n=== 2. REPORTING PIPELINE: ΑΞΙΟΛΟΓΗΣΕΙΣ ΦΙΛΑΘΛΩΝ ΑΝΑ ΤΜΗΜΑ ΘΥΡΑΣ 1 ===");
const sectionReviewsReport = db.seats_catalog.aggregate([
  { $match: { "rating_stats.review_count": { $gt: 0 } } },
  { $unwind: "$reviews" },
  {
    $group: {
      _id: {
        section: "$section",
        section_name: "$section_name"
      },
      total_reviews: { $sum: 1 },
      average_rating: { $avg: "$reviews.rating" },
      five_star_reviews: {
        $sum: { $cond: [{ $eq: ["$reviews.rating", 5] }, 1, 0] }
      },
      latest_review_date: { $max: "$reviews.created_at" }
    }
  },
  {
    $project: {
      _id: 0,
      section: "$_id.section",
      section_name: "$_id.section_name",
      total_reviews: 1,
      average_rating: { $round: ["$average_rating", 2] },
      five_star_percentage: {
        $round: [
          { $multiply: [{ $divide: ["$five_star_reviews", "$total_reviews"] }, 100] },
          1
        ]
      },
      latest_review_date: 1
    }
  },
  { $sort: { average_rating: -1, total_reviews: -1 } }
]).toArray();

printjson(sectionReviewsReport);


print("\n=== 3. REPORTING PIPELINE: ΔΗΜΟΦΙΛΕΣΤΕΡΑ ΦΙΛΤΡΑ ΑΝΑΖΗΤΗΣΗΣ (search_logs) ===");
const popularAmenitiesSearch = db.search_logs.aggregate([
  { $match: { "applied_filters.amenities": { $exists: true, $ne: [] } } },
  { $unwind: "$applied_filters.amenities" },
  {
    $group: {
      _id: "$applied_filters.amenities",
      search_frequency: { $sum: 1 },
      avg_results_returned: { $avg: "$results_count" },
      avg_query_time_ms: { $avg: "$execution_time_ms" }
    }
  },
  {
    $project: {
      _id: 0,
      amenity_filter: "$_id",
      search_frequency: 1,
      avg_results_returned: { $round: ["$avg_results_returned", 0] },
      avg_query_time_ms: { $round: ["$avg_query_time_ms", 2] }
    }
  },
  { $sort: { search_frequency: -1 } }
]).toArray();

printjson(popularAmenitiesSearch);


print("\n=== 4. ΕΝΗΜΕΡΩΣΕΙΣ ΕΓΓΡΑΦΩΝ ($push, $inc, $set) ===");
const targetSeatId = 4005;
const newReview = {
  review_id: "rev_manual_999",
  fan_username: "nikos_kastoria",
  rating: 5,
  comment: "Εξαιρετική θέση στην κεντρική κερκίδα, καθαρή οπτική γωνία!",
  match_attended: "Kastoria FC - Μακεδονικός Σιάτιστας",
  created_at: new Date()
};

// Βήμα 4α: Προσθήκη κριτικής ($push), αύξηση μετρητή ($inc) & ενημέρωση ημερομηνίας ($set)
const updateRes1 = db.seats_catalog.updateOne(
  { seat_id: targetSeatId },
  {
    $push: { reviews: newReview },
    $inc: { "rating_stats.review_count": 1 },
    $set: { updated_at: new Date() }
  }
);
print("Αποτέλεσμα προσθήκης κριτικής ($push / $inc / $set):");
printjson(updateRes1);

// Βήμα 4β: Ατομικός επανυπολογισμός του avg_rating μέσω Aggregation Pipeline Update ($set)
const updateRes2 = db.seats_catalog.updateOne(
  { seat_id: targetSeatId },
  [
    {
      $set: {
        "rating_stats.avg_rating": {
          $round: [{ $avg: "$reviews.rating" }, 2]
        }
      }
    }
  ]
);
print("Αποτέλεσμα επανυπολογισμού μέσης βαθμολογίας ($set με $avg):");
printjson(updateRes2);

// Βήμα 4γ: Μαζική ενημέρωση ($set + $addToSet) - Προσθήκη παροχής 'δωρεάν_wifi' σε όλες τις VIP θέσεις
const bulkVipUpdate = db.seats_catalog.updateMany(
  { price_tier: "VIP" },
  {
    $addToSet: { amenities: "δωρεάν_wifi" },
    $set: { updated_at: new Date() }
  }
);
print("Αποτέλεσμα μαζικής αναβάθμισης VIP θέσεων:");
printjson(bulkVipUpdate);