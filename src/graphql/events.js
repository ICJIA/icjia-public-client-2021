import { gql } from "@/gql-client";

const GET_EVENTS = gql`
  query Events($eventsWhere: EventFiltersInput, $meetingsWhere: MeetingFiltersInput, $jobsWhere: JobFiltersInput, $grantsWhere: GrantFiltersInput) {
    events(sort: "start:asc", filters: $eventsWhere) {
      id: documentId
      created_at: createdAt
      updated_at: updatedAt
      published_at: publishedAt
      name
      start
      end
      timed
      summary
      category
      slug
      details
      meetings {
        title
        slug
      }
      posts {
        title
        slug
      }
      tags {
        title
        slug
      }
    }
    meetings(sort: "start:asc", filters: $meetingsWhere) {
      id: documentId
      name: title
      summary
      slug
      isCancelled
      start
      end
      category
      created_at: createdAt
      updated_at: updatedAt
      published_at: publishedAt
      tags {
        title
        slug
      }
    }
    jobs(sort: "start:asc", filters: $jobsWhere) {
      id: documentId
      title
      summary
      slug
      start
      end
      category
      created_at: createdAt
      updated_at: updatedAt
      published_at: publishedAt
      tags {
        title
        slug
      }
    }

    grants(sort: "start:asc", filters: $grantsWhere) {
      id: documentId
      name: title
      slug
      summary
      start
      category
      end
      created_at: createdAt
      updated_at: updatedAt
      published_at: publishedAt
      tags(sort: "title:asc") {
        title
        slug
      }
    }
  }
`;

const GET_SINGLE_EVENT_QUERY = gql`
  query singleEvent($slug: String!) {
    events(filters: { slug: { eq: $slug } }) {
      id: documentId
      created_at: createdAt
      updated_at: updatedAt
      published_at: publishedAt
      name
      start
      end
      timed
      summary
      category
      slug
      details
      meetings {
        title
        slug
      }
      posts {
        title
        slug
      }
      tags {
        title
        slug
      }
    }
  }
`;

export { GET_EVENTS, GET_SINGLE_EVENT_QUERY };
