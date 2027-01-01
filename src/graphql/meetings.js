/* eslint-disable graphql/template-strings */
import { gql } from "@/gql-client";

const GET_ALL_MEETINGS_QUERY = gql`
  query allMeetings {
    meetings(sort: "start:desc") {
      id: documentId
      title
      slug
      summary
      created_at: createdAt
      updated_at: updatedAt
      published_at: publishedAt
      isCancelled
      start
      end
      category
      body
      posts {
        title
        slug
      }
      events {
        title: name
        slug
      }
      tags {
        title
        slug
      }
      attachments {
        id: documentId
        formats
        size
        name
        ext
        url
        updated_at: updatedAt
        created_at: createdAt

        hash
      }
      external {
        title
        url
      }
    }
  }
`;

const GET_SINGLE_MEETING_QUERY = gql`
  query singleMeeting($slug: String!) {
    meetings(filters: { slug: { eq: $slug } }) {
      id: documentId
      title
      slug
      summary
      isCancelled
      body
      start
      end
      category
      created_at: createdAt
      updated_at: updatedAt
      posts {
        title
        slug
      }
      events {
        title: name
        slug
      }
      published_at: publishedAt
      attachments {
        id: documentId
        formats
        size
        name
        ext
        url
        updated_at: updatedAt
        created_at: createdAt
        hash
      }
      external {
        title
        url
      }
      tags {
        title
        slug
      }
    }
  }
`;

const GET_MEETINGS_BY_CATEGORY_QUERY = gql`
  query meetingsByCat($category: String!) {
    meetings(filters: { category: { eq: $category } }) {
      id: documentId
      title
      slug
      summary
      body
      isCancelled
      start
      end
      category
      created_at: createdAt
      updated_at: updatedAt
      published_at: publishedAt
      attachments {
        id: documentId
        formats
        name
        ext
        url
        updated_at: updatedAt
        created_at: createdAt
        hash
        size
      }
      external {
        title
        url
      }
      tags {
        title
        slug
      }
    }
  }
`;

export {
  GET_ALL_MEETINGS_QUERY,
  GET_SINGLE_MEETING_QUERY,
  GET_MEETINGS_BY_CATEGORY_QUERY,
};
