/* eslint-disable graphql/template-strings */
import { gql } from "@/gql-client";

const GET_ALL_REQUIRED_FORMS_QUERY = gql`
  query allRequiredForms {
    requiredForms(sort: "publishedAt:desc") {
      id: documentId
      created_at: createdAt
      updated_at: updatedAt
      published_at: publishedAt
      title
      slug
      summary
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

export { GET_ALL_REQUIRED_FORMS_QUERY };
