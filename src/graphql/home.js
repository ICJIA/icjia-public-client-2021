import { gql } from "@/gql-client";
/* eslint-disable graphql/template-strings */
const GET_HOME = gql`
  query Home(
    # $now: String!
    # $eventLimit: Int!
    $postLimit: Int!
    $meetingLimit: Int!
    $fundingLimit: Int!
    $employmentLimit: Int!
  ) {
    home {
      homeBanner {
        id
        bannerText
        bannerColor
        whiteText
        dismissable
      }
      homeCarousel {
        title
        slide {
          title
          teaser
          grayscale
          tint
          opacity
          image {
            formats
            url
          }
        }
      }

      clickThroughBoxes {
        title
        url
        teaser
        icon
        datePosted
      }
    }

    # fundingEvents: grants(
    #   limit: $eventLimit
    #   where: { end_gte: $now }
    #   sort: "start:asc"
    # ) {
    #   id
    #   published_at
    #   title
    #   start
    #   end
    #   summary
    #   slug
    #   category
    # }

    # meetingEvents: meetings(
    #   limit: $eventLimit
    #   where: { end_gte: $now }
    #   sort: "start:asc"
    # ) {
    #   id
    #   published_at
    #   title
    #   start
    #   end
    #   summary
    #   slug
    #   category
    # }

    # communityEvents: events(
    #   limit: $eventLimit
    #   where: { category: "community", end_gte: $now }
    #   sort: "start:asc"
    # ) {
    #   name
    #   slug
    #   summary
    #   start
    #   category
    #   end
    #   published_at
    # }

    # trainingEvents: events(
    #   limit: $eventLimit
    #   where: { category: "training", end_gte: $now }
    #   sort: "start:asc"
    # ) {
    #   name
    #   slug
    #   summary
    #   start
    #   category
    #   end
    #   published_at
    # }

    featured: posts(
      sort: "publishedAt:desc"
      pagination: { limit: 3 }
      filters: { isFeatured: { eq: true } }
    ) {
      id: documentId
      title
      slug
      summary
      created_at: createdAt
      updated_at: updatedAt
      published_at: publishedAt
      dateOverride
      isFeatured
      splash {
        url
        formats
      }
    }

    posts(sort: "publishedAt:desc", pagination: { limit: $postLimit }) {
      id: documentId
      title
      slug
      summary
      created_at: createdAt
      updated_at: updatedAt
      published_at: publishedAt
      dateOverride
      category
      tags(sort: "title:asc") {
        title
        slug
      }
      splash {
        url
        formats
      }
    }

    meetings(sort: "end:desc", pagination: { limit: $meetingLimit }) {
      id: documentId
      title
      summary
      isCancelled
      slug
      start
      end
      created_at: createdAt
      updated_at: updatedAt
      published_at: publishedAt
    }

    jobs(sort: "publishedAt:desc", pagination: { limit: $employmentLimit }) {
      title
      slug
      start
      end
      category
      summary
      published_at: publishedAt
    }

    grants(sort: "start:desc", pagination: { limit: $fundingLimit }) {
      id: documentId
      title
      slug
      summary
      start
      category
      published_at: publishedAt
      end
      tags(sort: "title:asc") {
        title
        slug
      }
    }
  }
`;

export { GET_HOME };
