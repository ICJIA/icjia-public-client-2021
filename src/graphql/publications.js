import { gql } from "@/gql-client";

const GET_ALL_PUBLICATIONS_QUERY = gql`
  query allPubs {
    publications(pagination: { limit: 990 }, sort: "publishedAt:desc") {
      id: documentId
      published_at: publishedAt
      publicationDate
      title
      slug
      summary
      fileURL
      articleURL
      datasetURL
      applicationURL
      pubType
      tags
    }
  }
`;

const GET_SINGLE_PUBLICATION_QUERY = gql`
  query singlePub($slug: String!) {
    publications(filters: { slug: { eq: $slug } }) {
      id: documentId
      published_at: publishedAt
      publicationDate
      title
      slug
      summary
      fileURL
      articleURL
      datasetURL
      applicationURL
      pubType
      tags
    }
  }
`;

export { GET_ALL_PUBLICATIONS_QUERY, GET_SINGLE_PUBLICATION_QUERY };
