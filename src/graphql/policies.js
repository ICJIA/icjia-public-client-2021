import { gql } from "@/gql-client";

const GET_ALL_POLICIES_QUERY = gql`
  query allPolicies {
    policies(sort: "publishedAt:desc") {
      id: documentId
      created_at: createdAt
      updated_at: updatedAt
      published_at: publishedAt
      title
      slug
      summary
      searchMeta
      body
      category
      attachments {
        id: documentId
        created_at: createdAt
        updated_at: updatedAt
        size
        name
        ext
        url
      }
      tags {
        id: documentId
        title
        slug
      }
    }
  }
`;

const GET_SINGLE_POLICY_QUERY = gql`
  query singlePolicy($slug: String!) {
    policies(filters: { slug: { eq: $slug } }) {
      id: documentId
      created_at: createdAt
      updated_at: updatedAt
      published_at: publishedAt
      title
      slug
      summary
      searchMeta
      body
      category
      attachments {
        id: documentId
        created_at: createdAt
        updated_at: updatedAt
        size
        name
        ext
        url
      }
      tags {
        id: documentId
        title
        slug
      }
    }
  }
`;

export { GET_ALL_POLICIES_QUERY, GET_SINGLE_POLICY_QUERY };
